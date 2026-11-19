// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SYSTEM_CATEGORIES,
  type KitPricingConfig,
  type Product,
  type ProductId,
} from "@/lib/data";
import { resetOfflineDbForTests, saveCachedProducts } from "@/lib/offlineDb";

let mockLiveProducts: Product[] | undefined;
let mockLiveKitPricing: KitPricingConfig | undefined;

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useActiveProducts: () => ({
      products: mockLiveProducts,
      isLoading: mockLiveProducts === undefined,
    }),
    useKitPricingSetting: () => ({
      setting: mockLiveKitPricing,
      isLoading: mockLiveKitPricing === undefined,
    }),
    useCategories: () => ({
      categories: SYSTEM_CATEGORIES,
      isLoading: false,
    }),
  };
});

import { useOfflineCatalogCache } from "./useOfflineCatalogCache";

function setOnline(online: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value: online,
  });
  window.dispatchEvent(new Event(online ? "online" : "offline"));
}

describe("useOfflineCatalogCache", () => {
  beforeEach(async () => {
    mockLiveProducts = undefined;
    mockLiveKitPricing = undefined;
    setOnline(true);
    await resetOfflineDbForTests();
  });

  afterEach(async () => {
    setOnline(true);
    await resetOfflineDbForTests();
  });

  it("stays in loading state online until live catalog arrives when no snapshot exists yet", async () => {
    const { result } = renderHook(() => useOfflineCatalogCache());

    // Even after async IndexedDB read finishes empty, online initial fetch should stay loading.
    await new Promise((r) => setTimeout(r, 30));
    expect(result.current.isLoading).toBe(true);
    expect(result.current.products).toEqual([]);
  });

  it("serves cached products immediately offline without blocking on network", async () => {
    const cachedProduct: Product = {
      _id: "cached_1" as ProductId,
      _creationTime: 1,
      name: "Panel Offline 400W",
      brand: "JA Solar",
      type: "panel",
      wattage: 400,
      price: 120,
      stock: 5,
      description: "Guardado en IndexedDB",
      photos: [],
      active: true,
    };
    await saveCachedProducts([cachedProduct]);
    setOnline(false);

    const { result } = renderHook(() => useOfflineCatalogCache());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.products).toHaveLength(1);
    });

    expect(result.current.isFromCache).toBe(true);
    expect(result.current.products[0].name).toBe("Panel Offline 400W");
  });
});
