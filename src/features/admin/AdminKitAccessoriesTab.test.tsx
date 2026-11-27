// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  KitAccessoryRule,
  KitAccessoryRuleId,
  Product,
  ProductId,
} from "@/lib/data";

let mockRules: KitAccessoryRule[] = [];
let mockProducts: Product[] = [];
const mockCreateRule = vi.fn().mockResolvedValue(null);
const mockUpdateRule = vi.fn().mockResolvedValue(null);
const mockToggleRuleActive = vi.fn().mockResolvedValue(null);
const mockRemoveRule = vi.fn().mockResolvedValue(null);

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>(
    "@/lib/data",
  );
  return {
    ...actual,
    useAllKitAccessoryRules: () => ({ rules: mockRules, isLoading: false }),
    useAllProducts: () => ({ products: mockProducts, isLoading: false }),
    useCreateKitAccessoryRule: () => mockCreateRule,
    useUpdateKitAccessoryRule: () => mockUpdateRule,
    useToggleKitAccessoryRuleActive: () => mockToggleRuleActive,
    useRemoveKitAccessoryRule: () => mockRemoveRule,
  };
});

import { AdminKitAccessoriesTab } from "./AdminKitAccessoriesTab";

describe("AdminKitAccessoriesTab", () => {
  beforeEach(() => {
    mockCreateRule.mockClear();
    mockUpdateRule.mockClear();
    mockToggleRuleActive.mockClear();
    mockRemoveRule.mockClear();

    mockProducts = [
      {
        _id: "panel_core" as ProductId,
        _creationTime: 0,
        name: "Panel 550W Base",
        brand: "JA Solar",
        type: "panel",
        wattage: 550,
        price: 150,
        wholesalePrice: 135,
        stock: 10,
        description: "Panel base (no debe aparecer como accesorio)",
        photos: [],
        active: true,
      },
      {
        _id: "acc_breaker" as ProductId,
        _creationTime: 1,
        name: "Breaker DC 63A",
        brand: "Solary",
        type: "accesorio",
        wattage: 0,
        price: 45,
        wholesalePrice: 38,
        stock: 10,
        description: "Breaker para inversor hasta 6kW",
        photos: [],
        active: true,
      },
      {
        _id: "acc_base_hidden" as ProductId,
        _creationTime: 2,
        name: "Estructura Aluminio 4 Paneles",
        brand: "Solary",
        type: "accesorio",
        wattage: 0,
        price: 120,
        wholesalePrice: 105,
        stock: 0,
        description: "Base 4 paneles",
        photos: [],
        active: false,
      },
    ];

    mockRules = [
      {
        _id: "rule_1" as KitAccessoryRuleId,
        _creationTime: 10,
        name: "Protecciones Inversor 4-6 kW y 4 paneles",
        description: "Kit residencial mediano",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        minPanels: 4,
        maxPanels: 6,
        items: [
          { productId: "acc_breaker" as ProductId, qty: 1 },
          { productId: "acc_base_hidden" as ProductId, qty: 2 },
        ],
        active: true,
      },
    ];
  });

  afterEach(() => {
    cleanup();
  });

  it("renders rules with inverter wattage & panel criteria, warns on hidden/out-of-stock products, and supports toggle/delete", async () => {
    render(<AdminKitAccessoriesTab />);

    expect(
      screen.getByText("Protecciones Inversor 4-6 kW y 4 paneles"),
    ).toBeTruthy();
    expect(
      screen.getByText(/Inversor 4,000 W \(4 kW\) – 6,000 W \(6 kW\)/i),
    ).toBeTruthy();
    expect(screen.getByText("4 a 6 paneles")).toBeTruthy();

    // Explicit semantic warning badges for hidden or insufficient-stock products (AGENTS.md §15.3)
    expect(screen.getByText("Oculto en catálogo")).toBeTruthy();
    expect(screen.getByText("Stock insuficiente (0)")).toBeTruthy();

    // Toggle active status
    fireEvent.click(screen.getByRole("button", { name: /Desactivar/i }));
    await waitFor(() => {
      expect(mockToggleRuleActive).toHaveBeenCalledWith({
        ruleId: "rule_1",
        active: false,
      });
    });

    // Delete with inline confirmation
    fireEvent.click(
      screen.getByRole("button", {
        name: /Eliminar regla Protecciones Inversor 4-6 kW y 4 paneles/i,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Confirmar borrado/i }));
    await waitFor(() => {
      expect(mockRemoveRule).toHaveBeenCalledWith("rule_1");
    });
  });

  it("validates bounds and creates a new kit accessory rule", async () => {
    render(<AdminKitAccessoriesTab />);

    fireEvent.click(
      screen.getByRole("button", { name: /Nueva regla de accesorios/i }),
    );

    // Core kit products (panel/inversor/bateria) are excluded from the accessory dropdown
    const select = screen.getByLabelText(/Accesorio o componente/i);
    expect(select.textContent).not.toContain("Panel 550W Base");
    expect(select.textContent).toContain("Breaker DC 63A");

    fireEvent.change(screen.getByLabelText(/Nombre de la regla/i), {
      target: { value: "Regla Inversor 12 kW" },
    });
    fireEvent.change(screen.getByLabelText(/Wataje mínimo de inversor/i), {
      target: { value: "12000" },
    });
    fireEvent.change(screen.getByLabelText(/Wataje máximo de inversor/i), {
      target: { value: "6000" },
    });

    // Submitting with max < min shows validation alert
    fireEvent.click(screen.getByRole("button", { name: /Crear regla/i }));
    expect(
      screen.getByRole("alert").textContent,
    ).toMatch(/wataje máximo del inversor debe ser mayor o igual/i);
    expect(mockCreateRule).not.toHaveBeenCalled();

    // Fix max wattage, add accessory item, and submit
    fireEvent.change(screen.getByLabelText(/Wataje máximo de inversor/i), {
      target: { value: "15000" },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad mínima de paneles/i), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Agregar ítem/i }));

    fireEvent.click(screen.getByRole("button", { name: /Crear regla/i }));

    await waitFor(() => {
      expect(mockCreateRule).toHaveBeenCalledWith({
        name: "Regla Inversor 12 kW",
        description: undefined,
        minInverterWattage: 12000,
        maxInverterWattage: 15000,
        minPanels: 8,
        maxPanels: undefined,
        items: [{ productId: "acc_breaker", qty: 1 }],
        active: true,
      });
    });
  });

  it("edits an existing rule and updates item quantities via 44px steppers without deleting rows", async () => {
    render(<AdminKitAccessoriesTab />);

    fireEvent.click(screen.getByRole("button", { name: /^Editar$/i }));

    fireEvent.click(
      screen.getByRole("button", {
        name: /Aumentar cantidad de Breaker DC 63A/i,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Reducir cantidad de Estructura Aluminio 4 Paneles/i,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(mockUpdateRule).toHaveBeenCalledWith({
        ruleId: "rule_1",
        name: "Protecciones Inversor 4-6 kW y 4 paneles",
        description: "Kit residencial mediano",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        minPanels: 4,
        maxPanels: 6,
        items: [
          { productId: "acc_breaker", qty: 2 },
          { productId: "acc_base_hidden", qty: 1 },
        ],
        active: true,
      });
    });
  });
});
