// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KitPricingConfig, Product, ProductId } from "@/lib/data";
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

const pricing: KitPricingConfig = {
  key: "kitPricing",
  montajeTiers: [{ maxPanels: 8, price: 200 }],
  montajeOverflowPrice: 350,
};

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
      <KitSummaryPanel
        kitPricing={pricing}
        isOnline={true}
        enqueueOrder={vi.fn()}
      />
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

  it("labels a complete kit, shows automatic wholesale discount net amount and percentage, panel-tier montaje and enables warranty only with montaje", () => {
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

    // Kit badge + automatic wholesale savings ($230.00 / 10%) on $2300 retail subtotal
    expect(screen.getByText("Kit solar")).toBeTruthy();
    expect(screen.getByText("Ahorro Kit Solar (10%)")).toBeTruthy();
    expect(screen.getByText("-$230.00")).toBeTruthy();
    expect(
      screen.getByText(/sobre el importe con precios minoristas por armar un Kit Solar/i),
    ).toBeTruthy();

    const garantiaCheckbox = screen.getByLabelText(
      /Incluir garantía extendida/i,
    ) as HTMLInputElement;
    expect(garantiaCheckbox.disabled).toBe(true);

    fireEvent.click(screen.getByLabelText(/Incluir montaje e instalación/i));
    expect(screen.getByText("$200.00", { selector: "dd" })).toBeTruthy();
    expect(garantiaCheckbox.disabled).toBe(false);

    fireEvent.click(garantiaCheckbox);
    // ($2300 - $230 + $200) * 5% = $113.50 -> total $2383.50
    expect(screen.getByText("$113.50", { selector: "dd" })).toBeTruthy();
    expect(screen.getByText("$2,383.50", { selector: "dd" })).toBeTruthy();
  });
});
