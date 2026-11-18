// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { Product, ProductId } from "@/lib/data";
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
    stock: 4,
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

  it("calculates subtotal, totalWattage, and montaje fijo / porcentaje accurately", () => {
    const panel = makeProduct({
      _id: "p1" as ProductId,
      wattage: 550,
      price: 165,
    });
    const inverter = makeProduct({
      _id: "p2" as ProductId,
      name: "Inversor 5kW",
      type: "inversor",
      wattage: 5000,
      price: 780,
    });

    const items = [
      { product: panel, qty: 2 },
      { product: inverter, qty: 1 },
    ];

    const summaryWithoutMontaje = calculateKitSummary(items, false, {
      mode: "fijo",
      value: 150,
    });
    expect(summaryWithoutMontaje).toEqual({
      itemCount: 3,
      lineCount: 2,
      subtotal: 1110,
      montajeCost: 0,
      total: 1110,
      totalWattage: 6100,
    });

    const summaryFijo = calculateKitSummary(items, true, {
      mode: "fijo",
      value: 150,
    });
    expect(summaryFijo.montajeCost).toBe(150);
    expect(summaryFijo.total).toBe(1260);

    const summaryPorcentaje = calculateKitSummary(items, true, {
      mode: "porcentaje",
      value: 10,
    });
    expect(summaryPorcentaje.montajeCost).toBe(111);
    expect(summaryPorcentaje.total).toBe(1221);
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

    // Sync with updated server inventory: panel stock dropped to 2, cable became inactive.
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
