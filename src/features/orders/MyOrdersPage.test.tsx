// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Order, OrderId, ProductId, UserId } from "@/lib/data";
import type { QueuedOrder } from "@/lib/offlineDb";

let mockOrders: Order[] = [];

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAuthStatus: () => ({ isAuthenticated: true, isLoading: false }),
    useMyOrders: () => ({ orders: mockOrders, isLoading: false }),
  };
});

import { MyOrdersPage } from "./MyOrdersPage";

describe("MyOrdersPage", () => {
  afterEach(() => {
    cleanup();
    mockOrders = [];
  });

  it("displays kit savings net amount and percentage on queued and confirmed kit orders, hiding on cancelled orders", () => {
    const queuedKit: QueuedOrder = {
      clientOrderId: "offline-1",
      items: [{ productId: "p1" as ProductId, qty: 4 }],
      itemsSummary: [
        {
          productId: "p1" as ProductId,
          name: "Panel 550W",
          qty: 4,
          unitPrice: 150,
          wattage: 550,
          type: "panel",
        },
        {
          productId: "i1" as ProductId,
          name: "Inversor 5kW",
          qty: 1,
          unitPrice: 700,
          wattage: 5000,
          type: "inversor",
        },
        {
          productId: "b1" as ProductId,
          name: "Batería 48V",
          qty: 1,
          unitPrice: 1000,
          wattage: 4800,
          type: "bateria",
        },
        {
          productId: "acc1" as ProductId,
          name: "Kit Breakers DC",
          qty: 1,
          unitPrice: 100,
          wattage: 0,
          type: "accesorio",
        },
      ],
      isKit: true,
      subtotal: 2300,
      discount: 230,
      discountPercentage: 10,
      montaje: true,
      montajeCost: 144.9,
      garantia: true,
      garantiaCost: 110.75,
      total: 2325.65,
      createdAt: 1_763_400_000_000,
      status: "pending",
    };

    mockOrders = [
      {
        _id: "ord_kit" as OrderId,
        _creationTime: 1_763_400_000_000,
        userId: "u1" as UserId,
        items: [
          {
            productId: "p1" as ProductId,
            name: "Panel 550W",
            qty: 2,
            unitPrice: 200,
            type: "panel",
            wattage: 550,
          },
          {
            productId: "i1" as ProductId,
            name: "Inversor 5kW",
            qty: 1,
            unitPrice: 800,
            type: "inversor",
            wattage: 5000,
          },
          {
            productId: "b1" as ProductId,
            name: "Batería 48V",
            qty: 1,
            unitPrice: 1000,
            type: "bateria",
            wattage: 4800,
          },
        ],
        isKit: true,
        subtotal: 2200,
        discount: 275,
        discountPercentage: 12.5,
        montaje: true,
        montajeCost: 134.75,
        garantia: true,
        garantiaCost: 102.99,
        total: 2162.74,
        status: "pendiente",
        createdAt: 1_763_400_000_000,
      },
      {
        _id: "ord_legacy_montaje" as OrderId,
        _creationTime: 1_763_395_000_000,
        userId: "u1" as UserId,
        items: [
          {
            productId: "p1" as ProductId,
            name: "Panel Antiguo",
            qty: 4,
            unitPrice: 150,
            type: "panel",
            wattage: 550,
          },
        ],
        isKit: true,
        subtotal: 2000,
        discount: 0,
        montaje: true,
        montajeCost: 200,
        total: 2200,
        status: "atendido",
        createdAt: 1_763_395_000_000,
      },
      {
        _id: "ord_cancelled" as OrderId,
        _creationTime: 1_763_390_000_000,
        userId: "u1" as UserId,
        items: [
          {
            productId: "p1" as ProductId,
            name: "Panel Cancelado",
            qty: 1,
            unitPrice: 200,
            type: "panel",
            wattage: 550,
          },
        ],
        isKit: true,
        subtotal: 200,
        discount: 20,
        discountPercentage: 10,
        montaje: false,
        montajeCost: 0,
        total: 180,
        status: "cancelado",
        createdAt: 1_763_390_000_000,
      },
    ];

    render(
      <MemoryRouter>
        <MyOrdersPage
          queuedOrders={[queuedKit]}
          isOnline={true}
          isSyncing={false}
          onFlushQueue={vi.fn()}
          onRetryOrder={vi.fn()}
          onDiscardOrder={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Ahorro Kit Solar (10%)")).toBeTruthy();
    expect(screen.getAllByText("Accesorios incluidos")).toHaveLength(1);
    expect(screen.getByText("-$230.00")).toBeTruthy();
    expect(
      screen.getByText("Con montaje 7% ($144.90) · Garantía 5% ($110.75)"),
    ).toBeTruthy();

    expect(screen.getByText("Ahorro Kit Solar (12.5%)")).toBeTruthy();
    expect(screen.getByText("-$275.00")).toBeTruthy();
    expect(
      screen.getByText("Incluye montaje 7% ($134.75) · Garantía 5% ($102.99)"),
    ).toBeTruthy();

    // Historical non-7% montaje order renders without falsely appending "7%"
    expect(screen.getByText("Incluye montaje ($200.00)")).toBeTruthy();

    // Cancelled order hides savings row
    expect(screen.queryByText("-$20.00")).toBeNull();

    // Every confirmed order card exposes a link to its detail & invoice view
    const detailLinks = screen.getAllByRole("link", {
      name: /Ver detalle y factura/i,
    });
    expect(detailLinks).toHaveLength(3);
    expect(detailLinks[0]?.getAttribute("href")).toBe("/pedidos/ord_kit");
    expect(detailLinks[1]?.getAttribute("href")).toBe(
      "/pedidos/ord_legacy_montaje",
    );
    expect(detailLinks[2]?.getAttribute("href")).toBe("/pedidos/ord_cancelled");
    expect(screen.getByText(/Factura N\.° SK-2025-ORDKIT/)).toBeTruthy();
  });
});
