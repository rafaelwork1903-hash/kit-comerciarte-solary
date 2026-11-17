// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { MontajeConfig, Product, ProductId } from "./data";
import {
  loadCachedMontaje,
  loadCachedProducts,
  resetOfflineDbForTests,
  saveCachedMontaje,
  saveCachedProducts,
} from "./offlineDb";

describe("offlineDb catalog snapshot cache", () => {
  beforeEach(async () => {
    await resetOfflineDbForTests();
  });

  afterEach(async () => {
    await resetOfflineDbForTests();
  });

  it("persists and reloads products and montaje settings for offline catalog browsing", async () => {
    const sampleProducts: Product[] = [
      {
        _id: "prod_a" as ProductId,
        _creationTime: 100,
        name: "Panel Bifacial 450W",
        brand: "Longi",
        type: "panel",
        wattage: 450,
        price: 140,
        stock: 18,
        description: "Alta captación",
        photos: [],
        active: true,
      },
    ];
    const sampleMontaje: MontajeConfig = {
      key: "montaje",
      mode: "porcentaje",
      value: 12,
    };

    await saveCachedProducts(sampleProducts);
    await saveCachedMontaje(sampleMontaje);

    const loadedProducts = await loadCachedProducts();
    const loadedMontaje = await loadCachedMontaje();

    expect(loadedProducts?.products).toEqual(sampleProducts);
    expect(loadedProducts?.updatedAt).toBeGreaterThan(0);
    expect(loadedMontaje?.montaje).toEqual(sampleMontaje);
  });
});
