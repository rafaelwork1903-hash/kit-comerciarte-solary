// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AdminOrder,
  OrderId,
  OrderStatus,
  ProductId,
  UserId,
} from "@/lib/data";

let mockOrders: AdminOrder[] = [];
let lastStatusFilter: OrderStatus | undefined;
const mockUpdateStatus = vi.fn().mockResolvedValue(null);
const mockCancelOrder = vi.fn().mockResolvedValue(null);
const mockRemoveOrder = vi.fn().mockResolvedValue(null);

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAllOrders: (status?: OrderStatus) => {
      lastStatusFilter = status;
      return {
        orders:
          status === undefined
            ? mockOrders
            : mockOrders.filter((order) => order.status === status),
        isLoading: false,
      };
    },
    useUpdateOrderStatus: () => mockUpdateStatus,
    useCancelOrder: () => mockCancelOrder,
    useRemoveOrder: () => mockRemoveOrder,
  };
});

import { AdminOrdersTab } from "./AdminOrdersTab";

function makeSampleOrder(
  overrides: Partial<AdminOrder> = {},
): AdminOrder {
  return {
    _id: "ord_sample" as OrderId,
    _creationTime: 1_763_400_000_000,
    userId: "u1" as UserId,
    items: [
      {
        productId: "p1" as ProductId,
        name: "Panel 550W",
        qty: 2,
        unitPrice: 150,
        type: "panel",
        wattage: 550,
      },
    ],
    isKit: false,
    subtotal: 300,
    discount: 0,
    montaje: false,
    montajeCost: 0,
    garantia: false,
    garantiaCost: 0,
    total: 300,
    status: "pendiente",
    createdAt: 1_763_400_000_000,
    customer: {
      name: "Elena Solar",
      email: "elena@example.com",
      phone: "+5355112233",
      ci: "85010112345",
      address: "Av. Libertad #88",
      houseVoltage: "220",
    },
    ...overrides,
  };
}

describe("AdminOrdersTab", () => {
  beforeEach(() => {
    lastStatusFilter = undefined;
    mockUpdateStatus.mockClear();
    mockCancelOrder.mockClear();
    mockRemoveOrder.mockClear();
  });

  afterEach(() => {
    cleanup();
    mockOrders = [];
  });

  it("renders Kit solar tag, per-item wattage breakdown, address, voltage, discount, montaje and 5% warranty", () => {
    mockOrders = [
      {
        _id: "ord_kit" as OrderId,
        _creationTime: 1_763_400_000_000,
        userId: "u1" as UserId,
        items: [
          {
            productId: "p1" as ProductId,
            name: "Panel 550W",
            qty: 4,
            unitPrice: 150,
            type: "panel",
            wattage: 550,
          },
          {
            productId: "i1" as ProductId,
            name: "Inversor 5kW",
            qty: 1,
            unitPrice: 700,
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
          {
            productId: "s1" as ProductId,
            name: "Estructura Aluminio",
            qty: 1,
            unitPrice: 100,
            type: "Estructuras",
            wattage: 0,
          },
        ],
        isKit: true,
        subtotal: 2400,
        discount: 240,
        discountPercentage: 10,
        montaje: true,
        montajeCost: 151.2,
        garantia: true,
        garantiaCost: 115.56,
        total: 2426.76,
        status: "pendiente",
        createdAt: 1_763_400_000_000,
        deliveryAddress: "Av. Libertad #88",
        houseVoltage: "220",
        customer: {
          name: "Elena Solar",
          email: "elena@example.com",
          phone: "+5355112233",
          ci: "85010112345",
          address: "Av. Libertad #88",
          houseVoltage: "220",
        },
      },
      {
        _id: "ord_legacy_tier" as OrderId,
        _creationTime: 1_763_395_000_000,
        userId: "u3" as UserId,
        items: [
          {
            productId: "p1" as ProductId,
            name: "Panel Histórico 550W",
            qty: 4,
            unitPrice: 150,
            type: "panel",
            wattage: 550,
          },
          {
            productId: "i1" as ProductId,
            name: "Inversor Histórico",
            qty: 1,
            unitPrice: 700,
            type: "inversor",
            wattage: 5000,
          },
          {
            productId: "b1" as ProductId,
            name: "Batería Histórica",
            qty: 1,
            unitPrice: 1000,
            type: "bateria",
            wattage: 4800,
          },
        ],
        isKit: true,
        subtotal: 2300,
        discount: 230,
        montaje: true,
        montajeCost: 200,
        garantia: false,
        garantiaCost: 0,
        total: 2270,
        status: "atendido",
        createdAt: 1_763_395_000_000,
        customer: {
          name: "Mario Histórico",
          email: "mario@example.com",
          phone: "+5355000000",
          ci: "80010112345",
          address: "Calle Histórica #1",
          houseVoltage: "220",
        },
      },
      {
        _id: "ord_single" as OrderId,
        _creationTime: 1_763_390_000_000,
        userId: "u2" as UserId,
        items: [
          {
            productId: "s1" as ProductId,
            name: "Cable MC4 10m",
            qty: 2,
            unitPrice: 45,
            type: "accesorio",
            wattage: 0,
          },
        ],
        isKit: false,
        subtotal: 90,
        discount: 0,
        montaje: false,
        montajeCost: 0,
        garantia: false,
        garantiaCost: 0,
        total: 90,
        status: "atendido",
        createdAt: 1_763_390_000_000,
        customer: {
          name: "Luis Solo",
          email: "luis@example.com",
          phone: "+5355998877",
          ci: "92020254321",
          address: "Calle 5 #12",
          houseVoltage: "110",
        },
      },
    ];

    render(
      <MemoryRouter>
        <AdminOrdersTab />
      </MemoryRouter>,
    );

    // Both kit orders receive the "Kit solar" badge (single accessory does not)
    expect(screen.getAllByText("Kit solar")).toHaveLength(2);
    // Only the kit order with complementary accessories receives "Accesorios incluidos"
    expect(screen.getAllByText("Accesorios incluidos")).toHaveLength(1);

    // Per-item wattage breakdown (4*550W = 2,200 W; 1*5000W = 5,000 W; 1*4800W = 4,800 W)
    expect(screen.getAllByText(/2,200 W \(2.20 kW\)/)).toHaveLength(2);
    expect(screen.getAllByText(/5,000 W \(5 kW\)/)).toHaveLength(2);
    expect(screen.getAllByText(/4,800 W \(4.80 kW\)/)).toHaveLength(2);

    // Customer address and voltage visible
    expect(screen.getByText("Av. Libertad #88")).toBeTruthy();
    expect(screen.getAllByText(/Vivienda: Posee 220 V/)).toHaveLength(2);
    expect(screen.getByText(/Vivienda: Solo 110 V/)).toBeTruthy();

    // Current 7% kit order gets "(7%)" label; historical $200 tier order keeps neutral label
    expect(screen.getAllByText("Descuento Kit Solar (10%)")).toHaveLength(2);
    expect(screen.getByText("-$240.00")).toBeTruthy();
    expect(screen.getByText("Montaje profesional incluido (7%)")).toBeTruthy();
    expect(screen.getByText("$151.20")).toBeTruthy();
    expect(screen.getByText("$115.56")).toBeTruthy();
    expect(screen.getByText("$2,426.76")).toBeTruthy();

    expect(screen.getByText("Montaje profesional incluido")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();

    const invoiceLinks = screen.getAllByRole("link", { name: /Ver factura/i });
    expect(invoiceLinks).toHaveLength(3);
    expect(invoiceLinks[0]?.getAttribute("href")).toBe("/pedidos/ord_kit");
    expect(invoiceLinks[1]?.getAttribute("href")).toBe(
      "/pedidos/ord_legacy_tier",
    );
    expect(invoiceLinks[2]?.getAttribute("href")).toBe("/pedidos/ord_single");
  });

  it("supports inline confirmation to cancel or remove active orders returning stock", async () => {
    const order = makeSampleOrder({ _id: "ord_active" as OrderId });
    mockOrders = [order];

    render(
      <MemoryRouter>
        <AdminOrdersTab />
      </MemoryRouter>,
    );

    // Open cancel inline confirmation and abort with Volver
    fireEvent.click(screen.getByRole("button", { name: /Cancelar pedido/i }));
    expect(
      screen.getByText("¿Cancelar este pedido? Los artículos volverán al stock."),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Volver" }));
    expect(mockCancelOrder).not.toHaveBeenCalled();

    // Re-open cancel confirmation and confirm
    fireEvent.click(screen.getByRole("button", { name: /Cancelar pedido/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Confirmar cancelación/i }),
    );

    await waitFor(() => {
      expect(mockCancelOrder).toHaveBeenCalledTimes(1);
      expect(mockCancelOrder).toHaveBeenCalledWith("ord_active");
    });

    // Open delete confirmation for the same active order and confirm
    fireEvent.click(
      screen.getByRole("button", { name: /Eliminar pedido de Elena Solar/i }),
    );
    expect(
      screen.getByText("¿Eliminar este pedido? Los artículos volverán al stock."),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Confirmar borrado/i }));

    await waitFor(() => {
      expect(mockRemoveOrder).toHaveBeenCalledTimes(1);
      expect(mockRemoveOrder).toHaveBeenCalledWith("ord_active");
    });
  });

  it("filters by Cancelados tab and allows permanent deletion without double stock prompt", async () => {
    const cancelledOrder = makeSampleOrder({
      _id: "ord_cancelled" as OrderId,
      status: "cancelado",
      cancelledAt: 1_763_400_500_000,
    });
    mockOrders = [cancelledOrder];

    render(
      <MemoryRouter>
        <AdminOrdersTab />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Cancelados" }));
    expect(lastStatusFilter).toBe("cancelado");

    expect(screen.getByText("Cancelado")).toBeTruthy();
    expect(screen.getByText("Artículos devueltos al stock")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Eliminar pedido de Elena Solar/i }),
    );
    expect(
      screen.getByText("¿Eliminar este pedido cancelado permanentemente?"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Confirmar borrado/i }));

    await waitFor(() => {
      expect(mockRemoveOrder).toHaveBeenCalledWith("ord_cancelled");
    });
  });
});
