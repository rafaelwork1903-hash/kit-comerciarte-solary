import { useEffect, useMemo, useState } from "react";
import { PackageSearch, Search, X } from "lucide-react";
import { useSearchParams } from "react-router";
import { Button, Input } from "@/components/ui";
import { KitMobileDock } from "@/features/kit-builder/KitMobileDock";
import { KitSummaryPanel } from "@/features/kit-builder/KitSummaryPanel";
import { useOfflineCatalogCache } from "@/hooks/useOfflineCatalogCache";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import type { ProductType } from "@/lib/data";
import {
  resolveEffectiveAccessoryRules,
  useKitStore,
} from "@/stores/kitStore";
import { ProductCard } from "./ProductCard";

export function CatalogPage({
  enqueueOrder,
}: {
  enqueueOrder: (draft: EnqueueOrderDraft) => Promise<unknown>;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("categoria");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    products: allCategoryProducts,
    categories,
    accessoryRules,
    isOnline,
    isFromCache,
    isLoading,
  } = useOfflineCatalogCache();

  const selectedType =
    initialCategory && categories.some((cat) => cat.key === initialCategory)
      ? initialCategory
      : undefined;

  const kitItems = useKitStore((state) => state.items);
  const addProduct = useKitStore((state) => state.addProduct);
  const setQuantity = useKitStore((state) => state.setQuantity);
  const syncCatalogProducts = useKitStore((state) => state.syncCatalogProducts);

  const { effectiveRules } = useMemo(
    () =>
      resolveEffectiveAccessoryRules(
        accessoryRules,
        allCategoryProducts,
        kitItems,
      ),
    [accessoryRules, allCategoryProducts, kitItems],
  );

  useEffect(() => {
    if (allCategoryProducts.length > 0 && isOnline && !isFromCache) {
      syncCatalogProducts(allCategoryProducts, effectiveRules);
    }
  }, [
    allCategoryProducts,
    effectiveRules,
    isFromCache,
    isOnline,
    syncCatalogProducts,
  ]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredProducts = allCategoryProducts.filter((product) => {
    if (selectedType && product.type !== selectedType) {
      return false;
    }
    if (!normalizedSearch) {
      return true;
    }
    return (
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.brand.toLowerCase().includes(normalizedSearch) ||
      product.description.toLowerCase().includes(normalizedSearch)
    );
  });

  const kitQuantityById = new Map(
    kitItems.map((entry) => [entry.product._id, entry.qty]),
  );

  function handleSelectType(type?: ProductType) {
    const next = new URLSearchParams(searchParams);
    if (type) {
      next.set("categoria", type);
    } else {
      next.delete("categoria");
    }
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-7 pb-28 lg:pb-10 space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink mb-1">
          Catálogo fotovoltaico
        </h1>
        <p className="text-sm text-ink-muted">
          Elige tus equipos para ver el desglose de potencia por equipo y armar tu kit solar en tienda.
          {isFromCache ? " Mostrando copia guardada en tu dispositivo." : ""}
        </p>
      </div>

      <div className="sticky top-14 z-30 -mx-4 border-b border-border bg-canvas px-4 py-3 space-y-2.5">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar panel, inversor, marca..."
            aria-label="Buscar equipos fotovoltaicos"
            className="pl-10 pr-10"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="relative">
          <nav
            aria-label="Filtrar por categoría"
            className="no-scrollbar -mx-4 px-4 pr-10 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              onClick={() => handleSelectType(undefined)}
              className={`min-h-11 sm:min-h-10 shrink-0 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                selectedType === undefined
                  ? "bg-action text-white border-action"
                  : "bg-surface text-ink-muted border-border-strong hover:bg-surface-muted hover:text-ink"
              }`}
            >
              Todos ({allCategoryProducts.length})
            </button>

            {categories.map((category) => {
              const count = allCategoryProducts.filter(
                (product) => product.type === category.key,
              ).length;
              const active = selectedType === category.key;
              return (
                <button
                  key={category.key}
                  type="button"
                  onClick={() => handleSelectType(category.key)}
                  className={`min-h-11 sm:min-h-10 shrink-0 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-action text-white border-action"
                      : "bg-surface text-ink-muted border-border-strong hover:bg-surface-muted hover:text-ink"
                  }`}
                >
                  {category.label} ({count})
                </button>
              );
            })}
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -right-4 w-10 bg-gradient-to-l from-canvas to-transparent sm:hidden"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <section aria-label="Equipos disponibles">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-40 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface p-4"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
                <PackageSearch className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-ink">
                  {allCategoryProducts.length === 0
                    ? "Aún no hay productos disponibles"
                    : "Ningún equipo coincide con tu filtro"}
                </h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto">
                  {allCategoryProducts.length === 0
                    ? isOnline
                      ? "El catálogo se actualizará en cuanto el equipo de tienda cargue los primeros productos."
                      : "Conéctate una primera vez a internet en la tienda para descargar los equipos del catálogo."
                    : "Prueba limpiando la búsqueda o seleccionando otra categoría fotovoltaica."}
                </p>
              </div>
              {(selectedType || searchQuery) && allCategoryProducts.length > 0 ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    handleSelectType(undefined);
                  }}
                >
                  Mostrar todo el catálogo
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  qtyInKit={kitQuantityById.get(product._id) ?? 0}
                  onAdd={(target) => addProduct(target, effectiveRules)}
                  onSetQuantity={(nextQty) =>
                    setQuantity(product._id, nextQty, effectiveRules)
                  }
                />
              ))}
            </div>
          )}
        </section>

        <aside className="hidden lg:block sticky top-48">
          <KitSummaryPanel
            isOnline={isOnline}
            enqueueOrder={enqueueOrder}
            accessoryRules={accessoryRules}
            catalogProducts={allCategoryProducts}
          />
        </aside>
      </div>

      <KitMobileDock
        isOnline={isOnline}
        enqueueOrder={enqueueOrder}
        accessoryRules={accessoryRules}
        catalogProducts={allCategoryProducts}
      />
    </div>
  );
}
