import { useEffect, useState } from "react";
import {
  useActiveProducts,
  useMontajeSetting,
  type MontajeConfig,
  type Product,
  type ProductType,
} from "@/lib/data";
import {
  loadCachedMontaje,
  loadCachedProducts,
  saveCachedMontaje,
  saveCachedProducts,
} from "@/lib/offlineDb";
import { useOnlineStatus } from "./useOnlineStatus";

type CachedCatalogState = {
  products: Product[] | undefined;
  montaje: MontajeConfig | undefined;
  updatedAt: number | null;
  hydrated: boolean;
};

/**
 * Provide active catalog products and montaje config with transparent IndexedDB fallback offline.
 */
export function useOfflineCatalogCache(typeFilter?: ProductType): {
  products: Product[];
  montajeSetting: MontajeConfig | null;
  isOnline: boolean;
  isFromCache: boolean;
  isLoading: boolean;
  lastSyncedAt: number | null;
} {
  const isOnline = useOnlineStatus();
  const { products: liveProducts, isLoading: isLiveProductsLoading } =
    useActiveProducts();
  const { setting: liveMontaje } = useMontajeSetting();

  const [cached, setCached] = useState<CachedCatalogState>({
    products: undefined,
    montaje: undefined,
    updatedAt: null,
    hydrated: false,
  });

  useEffect(() => {
    let active = true;

    Promise.all([loadCachedProducts(), loadCachedMontaje()])
      .then(([productSnap, montajeSnap]) => {
        if (!active) return;
        const timestamps = [
          productSnap?.updatedAt ?? 0,
          montajeSnap?.updatedAt ?? 0,
        ].filter((t) => t > 0);
        setCached({
          products: productSnap?.products,
          montaje: montajeSnap?.montaje,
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
    if (liveMontaje === undefined) return;
    let active = true;
    saveCachedMontaje(liveMontaje)
      .then((updatedAt) => {
        if (!active) return;
        setCached((prev) => ({
          ...prev,
          montaje: liveMontaje,
          updatedAt,
        }));
      })
      .catch(() => {
        // Ignore storage quota errors cleanly in restricted incognito browsers.
      });
    return () => {
      active = false;
    };
  }, [liveMontaje]);

  const resolvedProducts = liveProducts ?? cached.products ?? [];
  const filteredProducts = typeFilter
    ? resolvedProducts.filter((product) => product.type === typeFilter)
    : resolvedProducts;

  const resolvedMontaje = liveMontaje ?? cached.montaje ?? null;
  const hasAnyProducts =
    liveProducts !== undefined || cached.products !== undefined;
  const isFromCache =
    (liveProducts === undefined && cached.products !== undefined) ||
    !isOnline;
  const isLoading =
    !hasAnyProducts && (isOnline ? isLiveProductsLoading : !cached.hydrated);

  return {
    products: filteredProducts,
    montajeSetting: resolvedMontaje,
    isOnline,
    isFromCache,
    isLoading,
    lastSyncedAt: cached.updatedAt,
  };
}
