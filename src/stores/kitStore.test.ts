// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { KitPricing, Product, ProductId } from "@/lib/data";
import { calculateKitSummary, useKitStore } from "./kitStore";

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

const samplePricing: KitPricing = {
  montajeTiers: [{ maxPanels: 8, price: 200 }],
  montajeOverflowPrice: 350,
};

describe("kitStore & calculateKitSummary", () => {
  beforeEach(() => {
    localStorage.clear();
    useKitStore.getState().clearKit();
  });

  it("identifies a solar kit and calculates automatic wholesale discount, panel-tiered montaje and 5% warranty", () => {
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
    const nonKitSummary = calculateKitSummary(
      nonKitItems,
      true,
      true,
      samplePricing,
    );
    expect(nonKitSummary).toEqual({
      itemCount: 3,
      lineCount: 2,
      isKit: false,
      panelCount: 2,
      subtotal: 1000,
      discount: 0,
      discountPercentage: 0,
      montajeCost: 0,
      garantiaCost: 0,
      montajeApplied: false,
      garantiaApplied: false,
      total: 1000,
    });

    // Complete kit (4 panels = $600 + inverter $700 + battery $1000 = $2300 retail)
    // Wholesale: 4*$135 ($540) + $630 + $900 = $2070 -> $230 savings (10%)
    // Montaje (4 panels <= 8) = $200 -> $2270
    // Warranty (5% of $2270) = $113.50 -> Total $2383.50
    const kitItems = [
      { product: panel, qty: 4 },
      { product: inverter, qty: 1 },
      { product: battery, qty: 1 },
    ];
    const kitWithMontajeAndWarranty = calculateKitSummary(
      kitItems,
      true,
      true,
      samplePricing,
    );
    expect(kitWithMontajeAndWarranty).toEqual({
      itemCount: 6,
      lineCount: 3,
      isKit: true,
      panelCount: 4,
      subtotal: 2300,
      discount: 230,
      discountPercentage: 10,
      montajeCost: 200,
      garantiaCost: 113.5,
      montajeApplied: true,
      garantiaApplied: true,
      total: 2383.5,
    });
  });

  it("disables garantia automatically when montaje is turned off", () => {
    const store = useKitStore.getState();
    store.toggleMontaje(true);
    store.toggleGarantia(true);
    expect(useKitStore.getState().montaje).toBe(true);
    expect(useKitStore.getState().garantia).toBe(true);

    store.toggleMontaje(false);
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
