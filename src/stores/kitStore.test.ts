// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { KitAccessoryRuleSpec, Product, ProductId } from "@/lib/data";
import {
  calculateKitSummary,
  resolveEffectiveAccessoryRules,
  useKitStore,
} from "./kitStore";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: "prod_panel_1" as ProductId,
    _creationTime: 1,
    name: "Panel Solar 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 165,
    stock: 8,
    description: "Panel monocristalino",
    photos: [],
    active: true,
    ...overrides,
  };
}

describe("kitStore & calculateKitSummary", () => {
  beforeEach(() => {
    localStorage.clear();
    useKitStore.getState().clearKit();
  });

  it("identifies a solar kit and calculates automatic wholesale discount, 7% montaje and 5% warranty", () => {
    const panel = makeProduct({
      _id: "p1" as ProductId,
      wattage: 550,
      price: 150,
      wholesalePrice: 135,
    });
    const inverter = makeProduct({
      _id: "p2" as ProductId,
      name: "Inversor 5kW",
      type: "inversor",
      wattage: 5000,
      price: 700,
      wholesalePrice: 630,
    });
    const battery = makeProduct({
      _id: "p3" as ProductId,
      name: "Batería 48V",
      type: "bateria",
      wattage: 4800,
      price: 1000,
      wholesalePrice: 900,
    });

    // Partial order (not a kit): montaje and wholesale discount do not apply
    const nonKitItems = [
      { product: panel, qty: 2 },
      { product: inverter, qty: 1 },
    ];
    const nonKitSummary = calculateKitSummary(nonKitItems, true, true);
    expect(nonKitSummary).toEqual({
      itemCount: 3,
      lineCount: 2,
      isKit: false,
      panelCount: 2,
      inverterWattage: 5000,
      accessoriesApplied: false,
      subtotal: 1000,
      discount: 0,
      discountPercentage: 0,
      montajeCost: 0,
      garantiaCost: 0,
      montajeApplied: false,
      garantiaApplied: false,
      total: 1000,
    });

    // Core kit without accessories: wholesale discount applies ($230 / 10%),
    // but montaje and garantia are blocked until accessories are included
    const coreKitItems = [
      { product: panel, qty: 4 },
      { product: inverter, qty: 1 },
      { product: battery, qty: 1 },
    ];
    const bareKitSummary = calculateKitSummary(coreKitItems, true, true);
    expect(bareKitSummary).toEqual({
      itemCount: 6,
      lineCount: 3,
      isKit: true,
      panelCount: 4,
      inverterWattage: 5000,
      accessoriesApplied: false,
      subtotal: 2300,
      discount: 230,
      discountPercentage: 10,
      montajeCost: 0,
      garantiaCost: 0,
      montajeApplied: false,
      garantiaApplied: false,
      total: 2070,
    });

    // Complete kit + accessory ($100 retail / $90 wholesale):
    // Retail subtotal = $2400, Wholesale = $2160 -> $240 savings (10%)
    // Montaje (7% of $2160) = $151.20 -> $2311.20
    // Warranty (5% of $2311.20) = $115.56 -> Total $2426.76
    const accessory = makeProduct({
      _id: "acc1" as ProductId,
      name: "Breaker y Estructura",
      type: "accesorio",
      wattage: 0,
      price: 100,
      wholesalePrice: 90,
    });
    const kitItemsWithAccessories = [
      ...coreKitItems,
      { product: accessory, qty: 1 },
    ];
    const kitWithMontajeAndWarranty = calculateKitSummary(
      kitItemsWithAccessories,
      true,
      true,
    );
    expect(kitWithMontajeAndWarranty).toEqual({
      itemCount: 7,
      lineCount: 4,
      isKit: true,
      panelCount: 4,
      inverterWattage: 5000,
      accessoriesApplied: true,
      subtotal: 2400,
      discount: 240,
      discountPercentage: 10,
      montajeCost: 151.2,
      garantiaCost: 115.56,
      montajeApplied: true,
      garantiaApplied: true,
      total: 2426.76,
    });
  });

  it("requires accessories before enabling montaje, and disables montaje/garantia when accessories are removed", () => {
    const panel = makeProduct({ _id: "p1" as ProductId, type: "panel" });
    const inverter = makeProduct({
      _id: "i1" as ProductId,
      type: "inversor",
      wattage: 5000,
    });
    const battery = makeProduct({
      _id: "b1" as ProductId,
      type: "bateria",
      wattage: 4800,
    });
    const accessory = makeProduct({
      _id: "acc1" as ProductId,
      name: "Kit Breakers",
      type: "accesorio",
      wattage: 0,
    });

    const store = useKitStore.getState();
    store.addProduct(panel);
    store.addProduct(inverter);
    store.addProduct(battery);

    // Without accessories, toggleMontaje(true) stays false
    store.toggleMontaje(true);
    expect(useKitStore.getState().montaje).toBe(false);

    // Apply kit accessories -> now toggleMontaje and toggleGarantia succeed
    store.applyKitAccessories([{ product: accessory, qty: 2 }]);
    expect(
      useKitStore.getState().items.find((e) => e.product._id === accessory._id)
        ?.qty,
    ).toBe(2);

    store.toggleMontaje(true);
    store.toggleGarantia(true);
    expect(useKitStore.getState().montaje).toBe(true);
    expect(useKitStore.getState().garantia).toBe(true);

    store.toggleMontaje(false);
    expect(useKitStore.getState().montaje).toBe(false);
    expect(useKitStore.getState().garantia).toBe(false);

    // Removing accessories resets montaje and garantia automatically
    store.toggleMontaje(true);
    store.toggleGarantia(true);
    store.removeKitAccessories([accessory._id]);
    expect(useKitStore.getState().montaje).toBe(false);
    expect(useKitStore.getState().garantia).toBe(false);
  });

  it("clears stale montaje/garantia when rule-required accessories are no longer satisfied after panel or quantity changes", () => {
    const panel = makeProduct({ _id: "p1" as ProductId, type: "panel", stock: 10 });
    const inverter = makeProduct({
      _id: "i1" as ProductId,
      type: "inversor",
      wattage: 5000,
    });
    const battery = makeProduct({
      _id: "b1" as ProductId,
      type: "bateria",
      wattage: 4800,
    });
    const baseSmall = makeProduct({
      _id: "acc_small" as ProductId,
      name: "Base 2 paneles",
      type: "accesorio",
      wattage: 0,
      stock: 5,
    });
    const baseLarge = makeProduct({
      _id: "acc_large" as ProductId,
      name: "Base 4+ paneles",
      type: "accesorio",
      wattage: 0,
      stock: 5,
    });
    const hiddenAcc = makeProduct({
      _id: "acc_hidden" as ProductId,
      name: "Accesorio Oculto",
      type: "accesorio",
      wattage: 0,
      active: false,
    });

    const rawRules: KitAccessoryRuleSpec[] = [
      {
        _id: "r_small",
        name: "Kit 1-2 paneles",
        maxPanels: 2,
        items: [
          { productId: baseSmall._id, qty: 2 },
          { productId: hiddenAcc._id, qty: 1 },
        ],
        active: true,
      },
      {
        _id: "r_large",
        name: "Kit 4+ paneles",
        minPanels: 4,
        items: [{ productId: baseLarge._id, qty: 1 }],
        active: true,
      },
    ];

    const { effectiveRules } = resolveEffectiveAccessoryRules(
      rawRules,
      [panel, inverter, battery, baseSmall, baseLarge, hiddenAcc],
      [],
    );
    expect(effectiveRules[0]?.items).toEqual([
      { productId: baseSmall._id, qty: 2 },
    ]);

    const store = useKitStore.getState();
    store.addProduct(panel, effectiveRules);
    store.addProduct(inverter, effectiveRules);
    store.addProduct(battery, effectiveRules);

    // Apply required 2x baseSmall -> toggleMontaje + toggleGarantia succeed
    store.applyKitAccessories(
      [{ product: baseSmall, qty: 2 }],
      undefined,
      effectiveRules,
    );
    store.toggleMontaje(true, effectiveRules);
    store.toggleGarantia(true);
    expect(useKitStore.getState().montaje).toBe(true);
    expect(useKitStore.getState().garantia).toBe(true);

    // Decrementing baseSmall below required qty (2 -> 1) immediately clears montaje & garantia
    store.setQuantity(baseSmall._id, 1, effectiveRules);
    expect(useKitStore.getState().montaje).toBe(false);
    expect(useKitStore.getState().garantia).toBe(false);

    // Restore 2x baseSmall, re-enable montaje & garantia, then scale panels to 4 (triggers r_large requiring baseLarge)
    store.setQuantity(baseSmall._id, 2, effectiveRules);
    store.toggleMontaje(true, effectiveRules);
    store.toggleGarantia(true);
    expect(useKitStore.getState().montaje).toBe(true);

    store.setQuantity(panel._id, 4, effectiveRules);
    expect(useKitStore.getState().montaje).toBe(false);
    expect(useKitStore.getState().garantia).toBe(false);
  });

  it("caps added and updated quantities at available product stock", () => {
    const panel = makeProduct({ stock: 2 });
    const store = useKitStore.getState();

    store.addProduct(panel);
    store.addProduct(panel);
    store.addProduct(panel);

    expect(useKitStore.getState().items[0]?.qty).toBe(2);

    store.setQuantity(panel._id, 99);
    expect(useKitStore.getState().items[0]?.qty).toBe(2);

    store.setQuantity(panel._id, 0);
    expect(useKitStore.getState().items).toHaveLength(0);
  });

  it("ignores inactive or out-of-stock products and prunes stale items on sync", () => {
    const panel = makeProduct({ _id: "p1" as ProductId, stock: 5 });
    const cable = makeProduct({
      _id: "p2" as ProductId,
      type: "accesorio",
      stock: 3,
    });
    const inactive = makeProduct({
      _id: "p3" as ProductId,
      active: false,
      stock: 10,
    });

    const store = useKitStore.getState();
    store.addProduct(panel);
    store.setQuantity(panel._id, 4);
    store.addProduct(cable);
    store.addProduct(inactive);

    expect(useKitStore.getState().items).toHaveLength(2);

    store.syncCatalogProducts([
      { ...panel, stock: 2, price: 170 },
      { ...cable, active: false },
    ]);

    const synced = useKitStore.getState().items;
    expect(synced).toHaveLength(1);
    expect(synced[0].qty).toBe(2);
    expect(synced[0].product.price).toBe(170);
  });
});
