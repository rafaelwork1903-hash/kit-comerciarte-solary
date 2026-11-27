// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  SYSTEM_CATEGORIES,
  type KitAccessoryRule,
  type KitAccessoryRuleId,
  type Product,
  type ProductId,
} from "./data";
import {
  loadCachedAccessoryRules,
  loadCachedCategories,
  loadCachedProducts,
  resetOfflineDbForTests,
  saveCachedAccessoryRules,
  saveCachedCategories,
  saveCachedProducts,
} from "./offlineDb";

describe("offlineDb catalog snapshot cache", () => {
  beforeEach(async () => {
    await resetOfflineDbForTests();
  });

  afterEach(async () => {
    await resetOfflineDbForTests();
  });

  it("persists and reloads products and categories for offline catalog browsing", async () => {
    const sampleProducts: Product[] = [
      {
        _id: "prod_a" as ProductId,
        _creationTime: 100,
        name: "Panel Bifacial 450W",
        brand: "Longi",
        type: "panel",
        wattage: 450,
        price: 140,
        wholesalePrice: 122,
        stock: 18,
        description: "Alta captación",
        photos: [],
        active: true,
      },
    ];

    const sampleRules: KitAccessoryRule[] = [
      {
        _id: "rule_1" as KitAccessoryRuleId,
        _creationTime: 200,
        name: "Breaker 5kW",
        minInverterWattage: 4000,
        maxInverterWattage: 6000,
        items: [{ productId: "prod_a" as ProductId, qty: 1 }],
        active: true,
      },
    ];

    await saveCachedProducts(sampleProducts);
    await saveCachedCategories(SYSTEM_CATEGORIES);
    await saveCachedAccessoryRules(sampleRules);

    const loadedProducts = await loadCachedProducts();
    const loadedCategories = await loadCachedCategories();
    const loadedRules = await loadCachedAccessoryRules();

    expect(loadedProducts?.products).toEqual(sampleProducts);
    expect(loadedProducts?.updatedAt).toBeGreaterThan(0);
    expect(loadedCategories?.categories).toEqual(SYSTEM_CATEGORIES);
    expect(loadedRules?.rules).toEqual(sampleRules);
  });
});
