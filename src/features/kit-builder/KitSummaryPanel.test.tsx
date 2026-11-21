// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Product, ProductId } from "@/lib/data";
import { useKitStore } from "@/stores/kitStore";

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAuthStatus: () => ({ isAuthenticated: false, isLoading: false }),
    useCurrentUser: () => ({ user: null, isLoading: false }),
    useCreateOrder: () => vi.fn(),
    useGoogleAuth: () => ({
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
      flowError: null,
    }),
    usePasswordAuth: () => ({
      signInWithPassword: vi.fn(),
      signUpWithPassword: vi.fn(),
      signOut: vi.fn(),
    }),
  };
});

import { KitSummaryPanel } from "./KitSummaryPanel";

function makeProduct(overrides: Partial<Product>): Product {
  return {
    _id: "p1" as ProductId,
    _creationTime: 1,
    name: "Panel Bifacial 450W",
    brand: "Longi",
    type: "panel",
    wattage: 450,
    price: 140,
    stock: 10,
    description: "",
    photos: [],
    active: true,
    ...overrides,
  };
}

function renderPanel() {
  return render(
    <MemoryRouter>
      <KitSummaryPanel isOnline={true} enqueueOrder={vi.fn()} />
    </MemoryRouter>,
  );
}

describe("KitSummaryPanel", () => {
  beforeEach(() => {
    localStorage.clear();
    useKitStore.getState().clearKit();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows per-item wattage breakdown and hides kit extras when not a kit", () => {
    const panel = makeProduct({});
    const structure = makeProduct({
      _id: "s1" as ProductId,
      name: "Estructura Aluminio",
      type: "Estructuras",
      wattage: 0,
      price: 100,
    });

    useKitStore.getState().addProduct(panel);
    useKitStore.getState().setQuantity(panel._id, 2);
    useKitStore.getState().addProduct(structure);

    renderPanel();

    expect(screen.getByText("Potencia desglosada por equipo")).toBeTruthy();
    expect(screen.getByText(/2 × 450 W = 900 W/)).toBeTruthy();
    expect(screen.getByText(/Sin wataje \(Estructuras\)/)).toBeTruthy();
    expect(screen.queryByText("Kit solar", { selector: "span" })).toBeNull();
    expect(screen.queryByLabelText(/Incluir montaje e instalación/i)).toBeNull();
    expect(
      screen.getAllByText("$380.00", { selector: "dd" }),
    ).toHaveLength(2);
  });

  it("labels a complete kit, shows automatic wholesale discount net amount and percentage, 7% montaje and enables 5% warranty only with montaje", () => {
    const panel = makeProduct({ price: 150, wholesalePrice: 135 });
    const inverter = makeProduct({
      _id: "i1" as ProductId,
      name: "Inversor 5kW",
      type: "inversor",
      wattage: 5000,
      price: 700,
      wholesalePrice: 630,
    });
    const battery = makeProduct({
      _id: "b1" as ProductId,
      name: "Batería 48V",
      type: "bateria",
      wattage: 4800,
      price: 1000,
      wholesalePrice: 900,
    });

    const store = useKitStore.getState();
    store.addProduct(panel);
    store.setQuantity(panel._id, 4);
    store.addProduct(inverter);
    store.addProduct(battery);

    renderPanel();

    // Kit badge + automatic wholesale savings ($230.00 / 10%) on $2300 retail subtotal -> $2070 wholesale
    expect(screen.getByText("Kit solar")).toBeTruthy();
    expect(screen.getByText("Ahorro Kit Solar (10%)")).toBeTruthy();
    expect(screen.getByText("-$230.00")).toBeTruthy();
    expect(
      screen.getByText(/sobre el importe con precios minoristas por armar un Kit Solar/i),
    ).toBeTruthy();

    // Live preview amounts appear before checking montaje or garantía
    expect(screen.getByText("Incluir montaje e instalación (7%)")).toBeTruthy();
    expect(
      screen.getByText("Suma el 7% sobre el importe del kit"),
    ).toBeTruthy();
    expect(screen.getByText("+$144.90")).toBeTruthy();
    expect(screen.getByText("+$110.75")).toBeTruthy();

    const montajeCheckbox = screen.getByLabelText(
      /Incluir montaje e instalación \(7%\)/i,
    ) as HTMLInputElement;
    const garantiaCheckbox = screen.getByLabelText(
      /Incluir garantía extendida/i,
    ) as HTMLInputElement;
    expect(garantiaCheckbox.disabled).toBe(true);

    // 7% montaje on $2070 = $144.90
    fireEvent.click(montajeCheckbox);
    expect(screen.getByText("Montaje técnico (7%)")).toBeTruthy();
    expect(screen.getByText("$144.90", { selector: "dd" })).toBeTruthy();
    expect(garantiaCheckbox.disabled).toBe(false);

    fireEvent.click(garantiaCheckbox);
    // ($2070 + $144.90 = $2214.90) * 5% = $110.75 -> total $2325.65
    expect(screen.getByText("$110.75", { selector: "dd" })).toBeTruthy();
    expect(screen.getByText("$2,325.65", { selector: "dd" })).toBeTruthy();

    // Unchecking montaje disables and clears warranty automatically
    fireEvent.click(montajeCheckbox);
    expect(garantiaCheckbox.disabled).toBe(true);
    expect(garantiaCheckbox.checked).toBe(false);
    expect(screen.queryByText("Montaje técnico (7%)")).toBeNull();
    expect(screen.getByText("$2,070.00", { selector: "dd" })).toBeTruthy();
  });
});
