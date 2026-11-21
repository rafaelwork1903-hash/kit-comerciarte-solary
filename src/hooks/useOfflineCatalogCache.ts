import { useEffect, useRef, useState } from "react";
import {
  SYSTEM_CATEGORIES,
  useActiveProducts,
  useCategories,
  type CategoryDefinition,
  type Product,
  type ProductType,
} from "@/lib/data";
import {
  loadCachedCategories,
  loadCachedProducts,
  saveCachedCategories,
  saveCachedProducts,
} from "@/lib/offlineDb";
import { useOnlineStatus } from "./useOnlineStatus";

type CachedCatalogState = {
  products: Product[] | undefined;
  categories: CategoryDefinition[] | undefined;
  updatedAt: number | null;
  hydrated: boolean;
};

function usePersistSnapshot<T>(
  value: T | undefined,
  save: (data: T) => Promise<number>,
  onSaved: (data: T, updatedAt: number) => void,
) {
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  });

  useEffect(() => {
    if (value === undefined) return;
    let active = true;
    save(value)
      .then((updatedAt) => {
        if (active) {
          onSavedRef.current(value, updatedAt);
        }
      })
      .catch(() => {
        // Ignore storage quota errors cleanly in restricted incognito browsers.
      });
    return () => {
      active = false;
    };
  }, [value, save]);
}

/**
 * Provide active catalog products and categories with transparent IndexedDB fallback offline.
 */
export function useOfflineCatalogCache(typeFilter?: ProductType): {
  products: Product[];
  categories: CategoryDefinition[];
  isOnline: boolean;
  isFromCache: boolean;
  isLoading: boolean;
  lastSyncedAt: number | null;
} {
  const isOnline = useOnlineStatus();
  const { products: liveProducts, isLoading: isLiveProductsLoading } =
    useActiveProducts();
  const { categories: liveCategories, isLoading: isCategoriesLoading } =
    useCategories();

  const [cached, setCached] = useState<CachedCatalogState>({
    products: undefined,
    categories: undefined,
    updatedAt: null,
    hydrated: false,
  });

  useEffect(() => {
    let active = true;

    Promise.all([loadCachedProducts(), loadCachedCategories()])
      .then(([productSnap, categoriesSnap]) => {
        if (!active) return;
        const timestamps = [
          productSnap?.updatedAt ?? 0,
          categoriesSnap?.updatedAt ?? 0,
        ].filter((t) => t > 0);
        setCached({
          products: productSnap?.products,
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

  usePersistSnapshot(liveProducts, saveCachedProducts, (products, updatedAt) => {
    setCached((prev) => ({ ...prev, products, updatedAt }));
  });

  usePersistSnapshot(
    isCategoriesLoading ? undefined : liveCategories,
    saveCachedCategories,
    (categories, updatedAt) => {
      setCached((prev) => ({ ...prev, categories, updatedAt }));
    },
  );

  const resolvedProducts = liveProducts ?? cached.products ?? [];
  const filteredProducts = typeFilter
    ? resolvedProducts.filter((product) => product.type === typeFilter)
    : resolvedProducts;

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
    isOnline,
    isFromCache,
    isLoading,
    lastSyncedAt: cached.updatedAt,
  };
}
