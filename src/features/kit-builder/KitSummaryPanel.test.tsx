// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  KitAccessoryRule,
  KitAccessoryRuleId,
  Product,
  ProductId,
} from "@/lib/data";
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

import { KitMobileDock } from "./KitMobileDock";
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

function renderPanel(
  props: {
    accessoryRules?: KitAccessoryRule[];
    catalogProducts?: Product[];
  } = {},
) {
  return render(
    <MemoryRouter>
      <KitSummaryPanel
        isOnline={true}
        enqueueOrder={vi.fn()}
        accessoryRules={props.accessoryRules}
        catalogProducts={props.catalogProducts}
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

  it("enforces sequential Accesorios -> Montaje (7%) -> Garantía (5%) flow and hides montaje/garantía until accessories are added", () => {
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
    const breakerAccessory = makeProduct({
      _id: "acc1" as ProductId,
      name: "Breaker DC 63A y Base 4 Paneles",
      type: "accesorio",
      wattage: 0,
      price: 100,
      wholesalePrice: 90,
      stock: 5,
    });

    const rules: KitAccessoryRule[] = [
      {
        _id: "rule_5kw_4p" as KitAccessoryRuleId,
        _creationTime: 1,
        name: "Accesorios Inversor 4-6 kW y 4 paneles",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        minPanels: 4,
        maxPanels: 6,
        items: [{ productId: breakerAccessory._id, qty: 1 }],
        active: true,
      },
    ];

    const store = useKitStore.getState();
    store.addProduct(panel);
    store.setQuantity(panel._id, 4);
    store.addProduct(inverter);
    store.addProduct(battery);

    renderPanel({
      accessoryRules: rules,
      catalogProducts: [panel, inverter, battery, breakerAccessory],
    });

    // Step 0: Kit badge + wholesale discount ($230 / 10%) on $2300 retail -> $2070 wholesale
    expect(screen.getByText("Kit solar")).toBeTruthy();
    expect(screen.getByText("Ahorro Kit Solar (10%)")).toBeTruthy();
    expect(screen.getByText("-$230.00")).toBeTruthy();

    // Before adding accessories, neither Montaje nor Garantía is offered!
    expect(
      screen.queryByLabelText(/Incluir montaje e instalación/i),
    ).toBeNull();
    expect(screen.queryByLabelText(/Incluir garantía extendida/i)).toBeNull();

    // Step 1: Customer selects "Incluir accesorios y componentes del kit"
    const accessoriesCheckbox = screen.getByLabelText(
      /Incluir accesorios y componentes del kit/i,
    ) as HTMLInputElement;
    expect(accessoriesCheckbox.checked).toBe(false);
    expect(
      screen.getByText(
        /Para inversor de 5,000 W y 4 paneles: 1× Breaker DC 63A y Base 4 Paneles/i,
      ),
    ).toBeTruthy();

    fireEvent.click(accessoriesCheckbox);
    expect(accessoriesCheckbox.checked).toBe(true);

    // Kit now includes breakerAccessory ($2400 retail / $2160 wholesale, -$240 savings)
    // and Montaje (7%) + Garantía (5%) options appear!
    expect(screen.getByText("-$240.00")).toBeTruthy();
    const montajeCheckbox = screen.getByLabelText(
      /Incluir montaje e instalación \(7%\)/i,
    ) as HTMLInputElement;
    const garantiaCheckbox = screen.getByLabelText(
      /Incluir garantía extendida/i,
    ) as HTMLInputElement;
    expect(montajeCheckbox.checked).toBe(false);
    expect(garantiaCheckbox.disabled).toBe(true);

    // Step 2: 7% montaje on $2160 = $151.20 -> enables warranty checkbox
    fireEvent.click(montajeCheckbox);
    expect(screen.getByText("Montaje técnico (7%)")).toBeTruthy();
    expect(screen.getByText("$151.20", { selector: "dd" })).toBeTruthy();
    expect(garantiaCheckbox.disabled).toBe(false);

    // Step 3: 5% warranty on ($2160 + $151.20 = $2311.20) = $115.56 -> total $2426.76
    fireEvent.click(garantiaCheckbox);
    expect(screen.getByText("$115.56", { selector: "dd" })).toBeTruthy();
    expect(screen.getByText("$2,426.76", { selector: "dd" })).toBeTruthy();

    // Unchecking montaje disables and clears warranty automatically
    fireEvent.click(montajeCheckbox);
    expect(garantiaCheckbox.disabled).toBe(true);
    expect(garantiaCheckbox.checked).toBe(false);

    // Re-enable montaje & warranty, then uncheck accessories -> removes accessories and hides montaje & warranty
    fireEvent.click(montajeCheckbox);
    fireEvent.click(garantiaCheckbox);
    fireEvent.click(accessoriesCheckbox);
    expect(accessoriesCheckbox.checked).toBe(false);
    expect(
      screen.queryByLabelText(/Incluir montaje e instalación/i),
    ).toBeNull();
    expect(screen.queryByLabelText(/Incluir garantía extendida/i)).toBeNull();
    expect(screen.getByText("$2,070.00", { selector: "dd" })).toBeTruthy();

    // Re-select all 3 options, then modify panel quantity (4 -> 5, still within 4-6 panels rule):
    // all 3 options must uncheck and the auto-added accessory must be removed
    fireEvent.click(accessoriesCheckbox);
    fireEvent.click(
      screen.getByLabelText(/Incluir montaje e instalación \(7%\)/i),
    );
    fireEvent.click(screen.getByLabelText(/Incluir garantía extendida/i));
    expect(
      (
        screen.getByLabelText(
          /Incluir garantía extendida/i,
        ) as HTMLInputElement
      ).checked,
    ).toBe(true);

    fireEvent.click(
      screen.getByRole("button", {
        name: /Agregar otra unidad de Panel Bifacial 450W/i,
      }),
    );

    expect(accessoriesCheckbox.checked).toBe(false);
    expect(
      screen.queryByLabelText(/Incluir montaje e instalación/i),
    ).toBeNull();
    expect(screen.queryByLabelText(/Incluir garantía extendida/i)).toBeNull();
    expect(
      useKitStore
        .getState()
        .items.some((e) => e.product._id === breakerAccessory._id),
    ).toBe(false);

    // Re-select all 3 options, then modify the accessory quantity itself (1 -> 2):
    // keeps 2x breaker in cart, unchecks all 3 options, and avoids misleading "+" cost badge
    fireEvent.click(accessoriesCheckbox);
    fireEvent.click(
      screen.getByLabelText(/Incluir montaje e instalación \(7%\)/i),
    );
    fireEvent.click(screen.getByLabelText(/Incluir garantía extendida/i));

    fireEvent.click(
      screen.getByRole("button", {
        name: /Agregar otra unidad de Breaker DC 63A y Base 4 Paneles/i,
      }),
    );

    expect(accessoriesCheckbox.checked).toBe(false);
    expect(
      screen.queryByLabelText(/Incluir montaje e instalación/i),
    ).toBeNull();
    expect(screen.queryByLabelText(/Incluir garantía extendida/i)).toBeNull();
    expect(
      useKitStore
        .getState()
        .items.find((e) => e.product._id === breakerAccessory._id)?.qty,
    ).toBe(2);
    expect(screen.queryByText("+$90.00")).toBeNull();
  });

  it("keeps KitMobileDock in sync with KitSummaryPanel when a rule contains hidden products, avoids arbitrary catalog fallbacks, and lists all out-of-stock accessories", () => {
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
    const activeBreaker = makeProduct({
      _id: "acc_active" as ProductId,
      name: "Breaker DC 63A",
      type: "accesorio",
      wattage: 0,
      price: 100,
      wholesalePrice: 90,
      stock: 5,
      active: true,
    });
    const hiddenBase = makeProduct({
      _id: "acc_hidden" as ProductId,
      name: "Base Oculta",
      type: "accesorio",
      wattage: 0,
      price: 80,
      wholesalePrice: 70,
      stock: 0,
      active: false,
    });

    const ruleWithHiddenItem: KitAccessoryRule[] = [
      {
        _id: "rule_mixed" as KitAccessoryRuleId,
        _creationTime: 1,
        name: "Regla con ítem oculto",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        items: [
          { productId: activeBreaker._id, qty: 1 },
          { productId: hiddenBase._id, qty: 2 },
        ],
        active: true,
      },
    ];

    const store = useKitStore.getState();
    store.addProduct(panel);
    store.setQuantity(panel._id, 4);
    store.addProduct(inverter);
    store.addProduct(battery);
    store.applyKitAccessories([{ product: activeBreaker, qty: 1 }]);
    store.toggleMontaje(true);
    store.toggleGarantia(true);

    const catalog = [panel, inverter, battery, activeBreaker, hiddenBase];
    const { unmount } = render(
      <MemoryRouter>
        <KitMobileDock
          isOnline={true}
          enqueueOrder={vi.fn()}
          accessoryRules={ruleWithHiddenItem}
          catalogProducts={catalog}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Kit solar · \+Accesorios · \+Montaje · \+Garantía/i),
    ).toBeTruthy();
    expect(screen.getByText("$2,426.76")).toBeTruthy();

    // Modifying panel quantity unchecks all options in KitMobileDock too
    act(() => {
      store.setQuantity(panel._id, 5);
    });
    expect(screen.queryByText(/\+Accesorios|\+Montaje|\+Garantía/i)).toBeNull();
    expect(screen.getByText("$2,205.00")).toBeTruthy();
    unmount();

    // When no rule matches and no complementary items are in cart, does not pick arbitrary item [0]
    store.clearKit();
    store.addProduct(panel);
    store.addProduct(inverter);
    store.addProduct(battery);

    const { unmount: unmountNoMatch } = renderPanel({
      accessoryRules: [],
      catalogProducts: [panel, inverter, battery, activeBreaker],
    });
    const noRuleCheckbox = screen.getByLabelText(
      /Incluir accesorios y componentes del kit/i,
    ) as HTMLInputElement;
    expect(noRuleCheckbox.disabled).toBe(true);
    expect(
      screen.getByText(/No hay una regla automática para este kit/i),
    ).toBeTruthy();
    expect(screen.queryByText(/Sugerido:/i)).toBeNull();
    unmountNoMatch();

    // Multiple out-of-stock required accessories are all listed and block the toggle
    const lowStockBreaker = { ...activeBreaker, stock: 0 };
    const lowStockBase = makeProduct({
      _id: "acc_base_low" as ProductId,
      name: "Base 4 Paneles",
      type: "accesorio",
      wattage: 0,
      price: 120,
      stock: 1,
      active: true,
    });
    const multiOutOfStockRule: KitAccessoryRule[] = [
      {
        _id: "rule_oos" as KitAccessoryRuleId,
        _creationTime: 2,
        name: "Regla sin stock",
        minInverterWattage: 4000,
        items: [
          { productId: lowStockBreaker._id, qty: 1 },
          { productId: lowStockBase._id, qty: 2 },
        ],
        active: true,
      },
    ];
    renderPanel({
      accessoryRules: multiOutOfStockRule,
      catalogProducts: [panel, inverter, battery, lowStockBreaker, lowStockBase],
    });
    const oosCheckbox = screen.getByLabelText(
      /Incluir accesorios y componentes del kit/i,
    ) as HTMLInputElement;
    expect(oosCheckbox.disabled).toBe(true);
    expect(
      screen.getByText(/Stock insuficiente para Breaker DC 63A, Base 4 Paneles/i),
    ).toBeTruthy();
  });
});
