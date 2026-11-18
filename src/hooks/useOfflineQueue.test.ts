// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductId } from "@/lib/data";
import {
  deleteQueuedOrder,
  listQueuedOrders,
  resetOfflineDbForTests,
} from "@/lib/offlineDb";
import { useOfflineQueue, type EnqueueOrderDraft } from "./useOfflineQueue";

function setNavigatorOnline(online: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value: online,
  });
  window.dispatchEvent(new Event(online ? "online" : "offline"));
}

function makeDraft(
  overrides: Partial<EnqueueOrderDraft> = {},
): EnqueueOrderDraft {
  return {
    items: [{ productId: "prod_1" as ProductId, qty: 2 }],
    itemsSummary: [
      {
        productId: "prod_1" as ProductId,
        name: "Panel Solar 550W",
        qty: 2,
        unitPrice: 165,
        wattage: 550,
      },
    ],
    montaje: true,
    subtotal: 330,
    montajeCost: 150,
    total: 480,
    totalWattage: 1100,
    ...overrides,
  };
}

describe("useOfflineQueue", () => {
  beforeEach(async () => {
    setNavigatorOnline(false);
    await resetOfflineDbForTests();
    const existing = await listQueuedOrders();
    await Promise.all(
      existing.map((order) => deleteQueuedOrder(order.clientOrderId)),
    );
  });

  afterEach(async () => {
    setNavigatorOnline(true);
    await resetOfflineDbForTests();
  });

  it("enqueues orders offline and automatically syncs when network reconnects", async () => {
    const submitOrder = vi.fn().mockResolvedValue({ _id: "order_server_1" });
    const onOrderSynced = vi.fn();

    const { result } = renderHook(() =>
      useOfflineQueue({
        canSync: true,
        submitOrder,
        onOrderSynced,
      }),
    );

    await act(async () => {
      await result.current.enqueueOrder(
        makeDraft({ clientOrderId: "client-order-1" }),
      );
    });

    expect(result.current.pendingCount).toBe(1);
    expect(result.current.isOnline).toBe(false);
    expect(submitOrder).not.toHaveBeenCalled();

    // Simulate store internet reconnecting.
    await act(async () => {
      setNavigatorOnline(true);
    });

    await waitFor(() => {
      expect(submitOrder).toHaveBeenCalledTimes(1);
      expect(result.current.pendingCount).toBe(0);
    });

    expect(submitOrder).toHaveBeenCalledWith({
      items: [{ productId: "prod_1", qty: 2 }],
      montaje: true,
      clientOrderId: "client-order-1",
    });
    expect(onOrderSynced).toHaveBeenCalledTimes(1);
  });

  it("marks domain errors (e.g. insufficient stock) for review and allows manual retry or discard", async () => {
    const submitOrder = vi
      .fn()
      .mockRejectedValueOnce({
        data: { code: "INSUFFICIENT_STOCK", message: "Stock insuficiente para Panel" },
      })
      .mockResolvedValueOnce({ _id: "order_server_2" });

    setNavigatorOnline(true);

    const { result } = renderHook(() =>
      useOfflineQueue({
        canSync: false,
        submitOrder,
      }),
    );

    await act(async () => {
      await result.current.enqueueOrder(
        makeDraft({ clientOrderId: "client-order-2" }),
      );
    });

    await act(async () => {
      await result.current.flushQueue();
    });

    expect(result.current.pendingCount).toBe(0);
    expect(result.current.errorCount).toBe(1);
    expect(result.current.queuedOrders[0].errorMessage).toBe(
      "Stock insuficiente para Panel",
    );

    let retriedOk = false;
    await act(async () => {
      retriedOk = await result.current.retryOrder("client-order-2");
    });

    expect(retriedOk).toBe(true);
    expect(result.current.queuedOrders).toHaveLength(0);

    // Enqueue and discard an unwanted order cleanly.
    await act(async () => {
      await result.current.enqueueOrder(
        makeDraft({ clientOrderId: "client-order-3" }),
      );
      await result.current.discardOrder("client-order-3");
    });

    expect(result.current.queuedOrders).toHaveLength(0);
  });
});
