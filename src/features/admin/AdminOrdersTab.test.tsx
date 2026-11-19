// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminOrder, OrderId, ProductId, UserId } from "@/lib/data";

let mockOrders: AdminOrder[] = [];

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAllOrders: () => ({
      orders: mockOrders,
      isLoading: false,
    }),
    useUpdateOrderStatus: () => vi.fn(),
  };
});

import { AdminOrdersTab } from "./AdminOrdersTab";

describe("AdminOrdersTab", () => {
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
        montaje: true,
        montajeCost: 200,
        garantia: true,
        garantiaCost: 118,
        total: 2478,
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

    render(<AdminOrdersTab />);

    // Only the kit order receives the "Kit solar" badge
    expect(screen.getAllByText("Kit solar")).toHaveLength(1);

    // Per-item wattage breakdown (4*550W = 2,200 W; 1*5000W = 5,000 W; 1*4800W = 4,800 W)
    expect(screen.getByText(/2,200 W \(2.20 kW\)/)).toBeTruthy();
    expect(screen.getByText(/5,000 W \(5 kW\)/)).toBeTruthy();
    expect(screen.getByText(/4,800 W \(4.80 kW\)/)).toBeTruthy();

    // Customer address and voltage visible
    expect(screen.getByText("Av. Libertad #88")).toBeTruthy();
    expect(screen.getByText(/Vivienda: Posee 220 V/)).toBeTruthy();
    expect(screen.getByText(/Vivienda: Solo 110 V/)).toBeTruthy();

    // Discount, montaje and 5% warranty visible
    expect(screen.getByText("-$240.00")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();
    expect(screen.getByText("$118.00")).toBeTruthy();
    expect(screen.getByText("$2,478.00")).toBeTruthy();
  });
});
