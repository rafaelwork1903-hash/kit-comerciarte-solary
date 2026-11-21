// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SYSTEM_CATEGORIES,
  type Product,
  type ProductId,
} from "@/lib/data";
import { resetOfflineDbForTests, saveCachedProducts } from "@/lib/offlineDb";
import { calculateKitSummary } from "@/stores/kitStore";

let mockLiveProducts: Product[] | undefined;

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useActiveProducts: () => ({
      products: mockLiveProducts,
      isLoading: mockLiveProducts === undefined,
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

  it("serves cached products immediately offline and computes wholesale 7% montaje without server settings", async () => {
    const cachedProducts: Product[] = [
      {
        _id: "cached_panel" as ProductId,
        _creationTime: 1,
        name: "Panel Offline 400W",
        brand: "JA Solar",
        type: "panel",
        wattage: 400,
        price: 150,
        wholesalePrice: 135,
        stock: 10,
        description: "Guardado en IndexedDB",
        photos: [],
        active: true,
      },
      {
        _id: "cached_inverter" as ProductId,
        _creationTime: 2,
        name: "Inversor Offline 5kW",
        brand: "Growatt",
        type: "inversor",
        wattage: 5000,
        price: 700,
        wholesalePrice: 630,
        stock: 4,
        description: "Inversor",
        photos: [],
        active: true,
      },
      {
        _id: "cached_battery" as ProductId,
        _creationTime: 3,
        name: "Batería Offline 48V",
        brand: "Pylontech",
        type: "bateria",
        wattage: 4800,
        price: 1000,
        wholesalePrice: 900,
        stock: 4,
        description: "Batería",
        photos: [],
        active: true,
      },
    ];
    await saveCachedProducts(cachedProducts);
    setOnline(false);

    const { result } = renderHook(() => useOfflineCatalogCache());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.products).toHaveLength(3);
    });

    expect(result.current.isFromCache).toBe(true);
    expect(result.current.products[0].name).toBe("Panel Offline 400W");

    // 7% montaje and 5% warranty compute purely offline from cached products
    const offlineSummary = calculateKitSummary(
      [
        { product: result.current.products[0], qty: 4 },
        { product: result.current.products[1], qty: 1 },
        { product: result.current.products[2], qty: 1 },
      ],
      true,
      true,
    );
    expect(offlineSummary).toMatchObject({
      isKit: true,
      subtotal: 2300,
      discount: 230,
      montajeCost: 144.9,
      garantiaCost: 110.75,
      total: 2325.65,
    });
  });
});
