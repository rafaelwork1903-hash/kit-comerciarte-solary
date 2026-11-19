import { useCallback, useEffect, useRef, useState } from "react";
import { createOrder, type CreateOrderInput } from "@/lib/data";
import {
  deleteQueuedOrder,
  listQueuedOrders,
  putQueuedOrder,
  type OfflineOrderSummaryItem,
  type QueuedOrder,
} from "@/lib/offlineDb";
import { useOnlineStatus } from "./useOnlineStatus";

export type EnqueueOrderDraft = CreateOrderInput & {
  itemsSummary: OfflineOrderSummaryItem[];
  isKit?: boolean;
  subtotal: number;
  discount?: number;
  montajeCost: number;
  garantiaCost?: number;
  total: number;
};

export type OrderSubmitter = (input: CreateOrderInput) => Promise<unknown>;

function createClientOrderId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("network") ||
      msg.includes("failed to fetch") ||
      msg.includes("offline") ||
      msg.includes("timeout")
    );
  }
  return false;
}

function extractReadableError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof (error as { data?: unknown }).data === "object" &&
    (error as { data?: { message?: unknown } }).data?.message
  ) {
    return String((error as { data: { message: unknown } }).data.message);
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return "No se pudo confirmar el pedido pendiente";
}

export type UseOfflineQueueOptions = {
  canSync?: boolean;
  submitOrder?: OrderSubmitter;
  onOrderSynced?: (order: QueuedOrder) => void;
};

/**
 * Manage IndexedDB offline order queue and automatically flush pending orders on reconnect.
 */
export function useOfflineQueue(options: UseOfflineQueueOptions = {}) {
  const {
    canSync = true,
    submitOrder = createOrder,
    onOrderSynced,
  } = options;
  const isOnline = useOnlineStatus();
  const [queuedOrders, setQueuedOrders] = useState<QueuedOrder[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const inFlightRef = useRef<Promise<number> | null>(null);
  const onSyncedRef = useRef(onOrderSynced);
  const submitterRef = useRef(submitOrder);

  useEffect(() => {
    onSyncedRef.current = onOrderSynced;
    submitterRef.current = submitOrder;
  }, [onOrderSynced, submitOrder]);

  const reloadQueue = useCallback(async () => {
    const orders = await listQueuedOrders();
    setQueuedOrders(orders);
    return orders;
  }, []);

  useEffect(() => {
    let active = true;
    listQueuedOrders()
      .then((orders) => {
        if (active) {
          setQueuedOrders(orders);
        }
      })
      .catch(() => {
        // IndexedDB unavailable in private/unsupported browser.
      });
    return () => {
      active = false;
    };
  }, []);

  const enqueueOrder = useCallback(
    async (draft: EnqueueOrderDraft): Promise<QueuedOrder> => {
      const clientOrderId = draft.clientOrderId?.trim() || createClientOrderId();
      const record: QueuedOrder = {
        clientOrderId,
        items: draft.items,
        itemsSummary: draft.itemsSummary,
        montaje: draft.montaje,
        garantia: draft.garantia,
        isKit: draft.isKit,
        subtotal: draft.subtotal,
        discount: draft.discount,
        montajeCost: draft.montajeCost,
        garantiaCost: draft.garantiaCost,
        total: draft.total,
        createdAt: Date.now(),
        status: "pending",
      };

      await putQueuedOrder(record);
      await reloadQueue();
      return record;
    },
    [reloadQueue],
  );

  const discardOrder = useCallback(
    async (clientOrderId: string): Promise<void> => {
      await deleteQueuedOrder(clientOrderId);
      await reloadQueue();
    },
    [reloadQueue],
  );

  const flushQueue = useCallback(
    async (includeErrored = false): Promise<number> => {
      if (inFlightRef.current) {
        return await inFlightRef.current;
      }

      const task = (async () => {
        setIsSyncing(true);
        let syncedCount = 0;

        try {
          const current = await listQueuedOrders();
          for (const order of current) {
            if (!includeErrored && order.status === "error") {
              continue;
            }

            try {
              await submitterRef.current({
                items: order.items,
                montaje: order.montaje,
                ...(order.garantia !== undefined
                  ? { garantia: order.garantia }
                  : {}),
                clientOrderId: order.clientOrderId,
              });
              await deleteQueuedOrder(order.clientOrderId);
              syncedCount += 1;
              onSyncedRef.current?.(order);
            } catch (error) {
              if (isNetworkFailure(error)) {
                // Stop flushing remaining items while network is unstable.
                await putQueuedOrder({
                  ...order,
                  status: "pending",
                  errorMessage: undefined,
                });
                break;
              }

              await putQueuedOrder({
                ...order,
                status: "error",
                errorMessage: extractReadableError(error),
              });
            }
          }

          await reloadQueue();
          return syncedCount;
        } finally {
          setIsSyncing(false);
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = task;
      return await task;
    },
    [reloadQueue],
  );

  const retryOrder = useCallback(
    async (clientOrderId: string): Promise<boolean> => {
      const current = await listQueuedOrders();
      const target = current.find(
        (order) => order.clientOrderId === clientOrderId,
      );
      if (!target) {
        return false;
      }

      await putQueuedOrder({
        ...target,
        status: "pending",
        errorMessage: undefined,
      });
      await reloadQueue();

      const synced = await flushQueue(false);
      return synced > 0;
    },
    [flushQueue, reloadQueue],
  );

  const hasPendingOrders = queuedOrders.some(
    (order) => order.status === "pending",
  );

  useEffect(() => {
    if (!isOnline || !canSync || !hasPendingOrders) {
      return;
    }

    void flushQueue(false);
  }, [canSync, flushQueue, hasPendingOrders, isOnline]);

  return {
    queuedOrders,
    pendingCount: queuedOrders.filter((order) => order.status === "pending")
      .length,
    errorCount: queuedOrders.filter((order) => order.status === "error").length,
    isOnline,
    isSyncing,
    enqueueOrder,
    flushQueue,
    retryOrder,
    discardOrder,
  };
}
