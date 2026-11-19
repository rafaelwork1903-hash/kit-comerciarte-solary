import { useEffect, useState } from "react";
import {
  SYSTEM_CATEGORIES,
  useActiveProducts,
  useCategories,
  useKitPricingSetting,
  type CategoryDefinition,
  type KitPricingConfig,
  type Product,
  type ProductType,
} from "@/lib/data";
import {
  loadCachedCategories,
  loadCachedKitPricing,
  loadCachedProducts,
  saveCachedCategories,
  saveCachedKitPricing,
  saveCachedProducts,
} from "@/lib/offlineDb";
import { useOnlineStatus } from "./useOnlineStatus";

type CachedCatalogState = {
  products: Product[] | undefined;
  kitPricing: KitPricingConfig | undefined;
  categories: CategoryDefinition[] | undefined;
  updatedAt: number | null;
  hydrated: boolean;
};

/**
 * Provide active catalog products, categories, and kit pricing config with transparent IndexedDB fallback offline.
 */
export function useOfflineCatalogCache(typeFilter?: ProductType): {
  products: Product[];
  categories: CategoryDefinition[];
  kitPricing: KitPricingConfig | null;
  isOnline: boolean;
  isFromCache: boolean;
  isLoading: boolean;
  lastSyncedAt: number | null;
} {
  const isOnline = useOnlineStatus();
  const { products: liveProducts, isLoading: isLiveProductsLoading } =
    useActiveProducts();
  const { setting: liveKitPricing } = useKitPricingSetting();
  const { categories: liveCategories, isLoading: isCategoriesLoading } =
    useCategories();

  const [cached, setCached] = useState<CachedCatalogState>({
    products: undefined,
    kitPricing: undefined,
    categories: undefined,
    updatedAt: null,
    hydrated: false,
  });

  useEffect(() => {
    let active = true;

    Promise.all([
      loadCachedProducts(),
      loadCachedKitPricing(),
      loadCachedCategories(),
    ])
      .then(([productSnap, pricingSnap, categoriesSnap]) => {
        if (!active) return;
        const timestamps = [
          productSnap?.updatedAt ?? 0,
          pricingSnap?.updatedAt ?? 0,
          categoriesSnap?.updatedAt ?? 0,
        ].filter((t) => t > 0);
        setCached({
          products: productSnap?.products,
          kitPricing: pricingSnap?.kitPricing,
          categories: categoriesSnap?.categories,
          updatedAt: timestamps.length > 0 ? Math.max(...timestamps) : null,
          hydrated: true,
        });
      })
      .catch(() => {
        if (!active) return;
        setCached((prev) => ({ ...prev, hydrated: true }));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (liveProducts === undefined) return;
    let active = true;
    saveCachedProducts(liveProducts)
      .then((updatedAt) => {
        if (!active) return;
        setCached((prev) => ({
          ...prev,
          products: liveProducts,
          updatedAt,
        }));
      })
      .catch(() => {
        // Ignore storage quota errors cleanly in restricted incognito browsers.
      });
    return () => {
      active = false;
    };
  }, [liveProducts]);

  useEffect(() => {
    if (liveKitPricing === undefined) return;
    let active = true;
    saveCachedKitPricing(liveKitPricing)
      .then((updatedAt) => {
        if (!active) return;
        setCached((prev) => ({
          ...prev,
          kitPricing: liveKitPricing,
          updatedAt,
        }));
      })
      .catch(() => {
        // Ignore storage quota errors cleanly in restricted incognito browsers.
      });
    return () => {
      active = false;
    };
  }, [liveKitPricing]);

  useEffect(() => {
    if (isCategoriesLoading) return;
    let active = true;
    saveCachedCategories(liveCategories)
      .then((updatedAt) => {
        if (!active) return;
        setCached((prev) => ({
          ...prev,
          categories: liveCategories,
          updatedAt,
        }));
      })
      .catch(() => {
        // Ignore storage quota errors cleanly.
      });
    return () => {
      active = false;
    };
  }, [liveCategories, isCategoriesLoading]);

  const resolvedProducts = liveProducts ?? cached.products ?? [];
  const filteredProducts = typeFilter
    ? resolvedProducts.filter((product) => product.type === typeFilter)
    : resolvedProducts;

  const resolvedKitPricing = liveKitPricing ?? cached.kitPricing ?? null;
  const resolvedCategories = !isCategoriesLoading
    ? liveCategories
    : cached.categories ?? SYSTEM_CATEGORIES;

  const hasAnyProducts =
    liveProducts !== undefined || cached.products !== undefined;
  const isFromCache =
    (liveProducts === undefined && cached.products !== undefined) ||
    !isOnline;
  const isLoading =
    !hasAnyProducts && (isOnline ? isLiveProductsLoading : !cached.hydrated);

  return {
    products: filteredProducts,
    categories: resolvedCategories,
    kitPricing: resolvedKitPricing,
    isOnline,
    isFromCache,
    isLoading,
    lastSyncedAt: cached.updatedAt,
  };
}
