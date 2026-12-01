import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  areKitAccessoriesSatisfied,
  calculateOrderTotals,
  filterActiveAccessoryRules,
  isCoreKitProductType,
  type KitAccessoryRuleSpec,
  type OrderTotals,
  type Product,
  type ProductId,
} from "@/lib/data";

export type KitItem = {
  product: Product;
  qty: number;
};

export type AutoAddedAccessory = {
  productId: ProductId;
  qty: number;
};

export type KitSummary = OrderTotals & {
  itemCount: number;
  lineCount: number;
};

type KitStoreState = {
  items: KitItem[];
  accessoriesSelected: boolean;
  autoAddedAccessories: AutoAddedAccessory[];
  montaje: boolean;
  garantia: boolean;
  addProduct: (
    product: Product,
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  setQuantity: (
    productId: ProductId,
    qty: number,
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  removeProduct: (
    productId: ProductId,
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  applyKitAccessories: (
    accessories: KitItem[],
    previousRuleProductIds?: ProductId[],
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  removeKitAccessories: (productIds?: ProductId[]) => void;
  toggleMontaje: (
    enabled?: boolean,
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  toggleGarantia: (enabled?: boolean) => void;
  syncCatalogProducts: (
    products: Product[],
    accessoryRules?: KitAccessoryRuleSpec[],
  ) => void;
  clearKit: () => void;
};

/**
 * Filter active kit accessory rules against the active catalog + current kit items.
 * Shared across `CatalogPage`, `KitSummaryPanel`, and `KitMobileDock` so mobile
 * dock totals and badges stay strictly in sync with `KitSummaryPanel` and Convex.
 */
export function resolveEffectiveAccessoryRules<T extends KitAccessoryRuleSpec>(
  accessoryRules: T[],
  catalogProducts: Product[],
  kitItems: KitItem[],
): {
  effectiveRules: KitAccessoryRuleSpec[];
  productById: Map<string, Product>;
} {
  const productById = new Map<string, Product>();
  for (const product of catalogProducts) {
    productById.set(product._id, product);
  }
  for (const entry of kitItems) {
    if (!productById.has(entry.product._id)) {
      productById.set(entry.product._id, entry.product);
    }
  }

  const activeProductIds =
    productById.size > 0
      ? new Set(
          Array.from(productById.values())
            .filter((product) => product.active)
            .map((product) => product._id),
        )
      : undefined;

  return {
    effectiveRules: filterActiveAccessoryRules(
      accessoryRules,
      activeProductIds,
    ),
    productById,
  };
}

function mapKitItemsForPricing(items: KitItem[]) {
  return items.map((entry) => ({
    productId: entry.product._id,
    qty: entry.qty,
    unitPrice: entry.product.price,
    wholesalePrice: entry.product.wholesalePrice,
    wattage: entry.product.wattage,
    type: entry.product.type,
  }));
}

/**
 * Compute kit detection, item count, subtotal, automatic wholesale kit discount,
 * accessory satisfaction, 7% montaje (when accessories + montaje are selected on a kit),
 * 5% warranty (when montaje is selected), and final total.
 */
export function calculateKitSummary(
  items: KitItem[],
  montaje: boolean,
  garantia: boolean,
  accessoryRules?: KitAccessoryRuleSpec[],
  accessoriesSelected?: boolean,
): KitSummary {
  const allowAccessoriesOption = accessoriesSelected ?? true;
  const totals = calculateOrderTotals({
    items: mapKitItemsForPricing(items),
    montaje: allowAccessoriesOption ? montaje : false,
    garantia: allowAccessoriesOption ? garantia : false,
    accessoryRules,
  });

  const itemCount = items.reduce((sum, entry) => sum + entry.qty, 0);

  return {
    ...totals,
    accessoriesApplied: allowAccessoriesOption && totals.accessoriesApplied,
    itemCount,
    lineCount: items.length,
  };
}

function rollbackAutoAddedAccessories(
  items: KitItem[],
  autoAddedAccessories: AutoAddedAccessory[],
  preserveProductId?: ProductId,
  accessoryRules?: KitAccessoryRuleSpec[],
): {
  items: KitItem[];
  remainingAutoAdded: AutoAddedAccessory[];
} {
  if (autoAddedAccessories.length === 0) {
    return { items, remainingAutoAdded: [] };
  }

  // If the customer explicitly modified one of the kit's rule/auto-added
  // accessories itself, keep their edited quantity and sibling accessories
  // intact while releasing auto-add ownership of the edited product.
  const isModifiedKitAccessory =
    preserveProductId !== undefined &&
    (autoAddedAccessories.some(
      (entry) => entry.productId === preserveProductId,
    ) ||
      Boolean(
        accessoryRules?.some((rule) =>
          rule.items.some((item) => item.productId === preserveProductId),
        ),
      ));

  if (isModifiedKitAccessory) {
    return {
      items,
      remainingAutoAdded: autoAddedAccessories.filter(
        (entry) => entry.productId !== preserveProductId,
      ),
    };
  }

  // Otherwise, roll back quantities auto-added by the accessories checkbox so
  // stale/mismatched rule accessories are removed when options are unchecked.
  const subtractById = new Map<ProductId, number>();
  for (const entry of autoAddedAccessories) {
    subtractById.set(
      entry.productId,
      (subtractById.get(entry.productId) ?? 0) + entry.qty,
    );
  }

  const nextItems: KitItem[] = [];
  for (const item of items) {
    const toSubtract = subtractById.get(item.product._id) ?? 0;
    if (toSubtract <= 0) {
      nextItems.push(item);
      continue;
    }
    const remainingQty = item.qty - toSubtract;
    if (remainingQty > 0) {
      nextItems.push({ ...item, qty: remainingQty });
    }
  }

  return {
    items: nextItems,
    remainingAutoAdded: [],
  };
}

/**
 * Whenever any item quantity in the order is modified (added, incremented,
 * decremented, or removed), uncheck all previously selected kit options
 * (accessories, montaje, and warranty) and roll back auto-added accessories.
 */
function withResetKitOptions(
  nextItems: KitItem[],
  autoAddedAccessories: AutoAddedAccessory[],
  modifiedProductId?: ProductId,
  accessoryRules?: KitAccessoryRuleSpec[],
) {
  const { items, remainingAutoAdded } = rollbackAutoAddedAccessories(
    nextItems,
    autoAddedAccessories,
    modifiedProductId,
    accessoryRules,
  );
  return {
    items,
    accessoriesSelected: false,
    autoAddedAccessories: remainingAutoAdded,
    montaje: false,
    garantia: false,
  };
}

export const useKitStore = create<KitStoreState>()(
  persist(
    (set) => ({
      items: [],
      accessoriesSelected: false,
      autoAddedAccessories: [],
      montaje: false,
      garantia: false,

      addProduct: (product, accessoryRules) =>
        set((state) => {
          if (!product.active || product.stock <= 0) {
            return state;
          }

          const existingIndex = state.items.findIndex(
            (entry) => entry.product._id === product._id,
          );

          if (existingIndex === -1) {
            return withResetKitOptions(
              [...state.items, { product, qty: 1 }],
              state.autoAddedAccessories,
              product._id,
              accessoryRules,
            );
          }

          const existing = state.items[existingIndex];
          const nextQty = Math.min(product.stock, existing.qty + 1);
          if (nextQty === existing.qty) {
            return state;
          }

          const nextItems = [...state.items];
          nextItems[existingIndex] = { product, qty: nextQty };
          return withResetKitOptions(
            nextItems,
            state.autoAddedAccessories,
            product._id,
            accessoryRules,
          );
        }),

      setQuantity: (productId, qty, accessoryRules) =>
        set((state) => {
          const existingIndex = state.items.findIndex(
            (entry) => entry.product._id === productId,
          );
          if (existingIndex === -1) {
            return state;
          }

          const sanitizedQty = Math.floor(qty);
          if (sanitizedQty <= 0) {
            return withResetKitOptions(
              state.items.filter((entry) => entry.product._id !== productId),
              state.autoAddedAccessories,
              productId,
              accessoryRules,
            );
          }

          const existing = state.items[existingIndex];
          const clampedQty = Math.min(existing.product.stock, sanitizedQty);
          if (clampedQty <= 0) {
            return withResetKitOptions(
              state.items.filter((entry) => entry.product._id !== productId),
              state.autoAddedAccessories,
              productId,
              accessoryRules,
            );
          }
          if (clampedQty === existing.qty) {
            return state;
          }

          const nextItems = [...state.items];
          nextItems[existingIndex] = { ...existing, qty: clampedQty };
          return withResetKitOptions(
            nextItems,
            state.autoAddedAccessories,
            productId,
            accessoryRules,
          );
        }),

      removeProduct: (productId, accessoryRules) =>
        set((state) => {
          const exists = state.items.some(
            (entry) => entry.product._id === productId,
          );
          if (!exists) {
            return state;
          }
          return withResetKitOptions(
            state.items.filter((entry) => entry.product._id !== productId),
            state.autoAddedAccessories,
            productId,
            accessoryRules,
          );
        }),

      applyKitAccessories: (
        accessories,
        previousRuleProductIds,
        accessoryRules,
      ) =>
        set((state) => {
          const nextAccessoryIds = new Set(
            accessories.map((entry) => entry.product._id),
          );
          const staleAutoAdded = state.autoAddedAccessories.filter(
            (entry) => !nextAccessoryIds.has(entry.productId),
          );
          const staleExplicitIds = new Set(
            (previousRuleProductIds ?? []).filter(
              (id) => !nextAccessoryIds.has(id),
            ),
          );
          const subtractStaleById = new Map<ProductId, number>();
          for (const entry of staleAutoAdded) {
            subtractStaleById.set(
              entry.productId,
              (subtractStaleById.get(entry.productId) ?? 0) + entry.qty,
            );
          }

          const nextItems: KitItem[] = [];
          for (const item of state.items) {
            const autoSubtract = subtractStaleById.get(item.product._id) ?? 0;
            if (autoSubtract > 0) {
              const remaining = item.qty - autoSubtract;
              if (remaining > 0) {
                nextItems.push({ ...item, qty: remaining });
              }
              continue;
            }
            if (
              state.autoAddedAccessories.length === 0 &&
              staleExplicitIds.has(item.product._id)
            ) {
              continue;
            }
            nextItems.push(item);
          }

          const nextAutoAddedById = new Map<ProductId, number>();
          for (const entry of state.autoAddedAccessories) {
            if (nextAccessoryIds.has(entry.productId)) {
              nextAutoAddedById.set(entry.productId, entry.qty);
            }
          }

          for (const accessory of accessories) {
            const { product, qty } = accessory;
            if (!product.active || product.stock <= 0 || qty <= 0) {
              continue;
            }
            const clampedQty = Math.min(product.stock, Math.floor(qty));
            if (clampedQty <= 0) {
              continue;
            }
            const existingIndex = nextItems.findIndex(
              (entry) => entry.product._id === product._id,
            );
            if (existingIndex === -1) {
              nextItems.push({ product, qty: clampedQty });
              nextAutoAddedById.set(
                product._id,
                (nextAutoAddedById.get(product._id) ?? 0) + clampedQty,
              );
            } else {
              const existing = nextItems[existingIndex];
              const nextQty = Math.max(existing.qty, clampedQty);
              const addedDelta = nextQty - existing.qty;
              nextItems[existingIndex] = {
                product,
                qty: nextQty,
              };
              if (addedDelta > 0) {
                nextAutoAddedById.set(
                  product._id,
                  (nextAutoAddedById.get(product._id) ?? 0) + addedDelta,
                );
              }
            }
          }

          const nextAutoAdded: AutoAddedAccessory[] = Array.from(
            nextAutoAddedById.entries(),
          ).map(([productId, qty]) => ({ productId, qty }));

          const satisfied = areKitAccessoriesSatisfied(
            mapKitItemsForPricing(nextItems),
            accessoryRules,
          );

          return {
            items: nextItems,
            accessoriesSelected: satisfied,
            autoAddedAccessories: satisfied ? nextAutoAdded : [],
            montaje: false,
            garantia: false,
          };
        }),

      removeKitAccessories: (productIds) =>
        set((state) => {
          const idsToRemove =
            productIds && productIds.length > 0 ? new Set(productIds) : null;
          const nextItems = state.items.filter((entry) =>
            idsToRemove
              ? !idsToRemove.has(entry.product._id)
              : isCoreKitProductType(entry.product.type),
          );
          return {
            items: nextItems,
            accessoriesSelected: false,
            autoAddedAccessories: [],
            montaje: false,
            garantia: false,
          };
        }),

      toggleMontaje: (enabled, accessoryRules) =>
        set((state) => {
          const mapped = mapKitItemsForPricing(state.items);
          // Comportamiento previo (desactivado): permitía activar montaje en cualquier kit sin exigir accesorios.
          // if (!isKitComposition(mapped)) { return { montaje: false, garantia: false }; }
          if (
            !state.accessoriesSelected ||
            !areKitAccessoriesSatisfied(mapped, accessoryRules)
          ) {
            return {
              montaje: false,
              garantia: false,
            };
          }
          const nextMontaje =
            typeof enabled === "boolean" ? enabled : !state.montaje;
          return {
            montaje: nextMontaje,
            garantia: nextMontaje ? state.garantia : false,
          };
        }),

      toggleGarantia: (enabled) =>
        set((state) => {
          if (!state.accessoriesSelected || !state.montaje) {
            return { garantia: false };
          }
          const nextGarantia =
            typeof enabled === "boolean" ? enabled : !state.garantia;
          return { garantia: nextGarantia };
        }),

      syncCatalogProducts: (products, accessoryRules) =>
        set((state) => {
          if (state.items.length === 0) {
            return state;
          }

          const byId = new Map(products.map((product) => [product._id, product]));
          let changed = false;
          let qtyChanged = false;
          const nextItems: KitItem[] = [];

          for (const entry of state.items) {
            const latest = byId.get(entry.product._id);
            if (!latest || !latest.active || latest.stock <= 0) {
              changed = true;
              qtyChanged = true;
              continue;
            }
            const clampedQty = Math.min(entry.qty, latest.stock);
            if (clampedQty !== entry.qty) {
              changed = true;
              qtyChanged = true;
            } else if (latest !== entry.product) {
              changed = true;
            }
            nextItems.push({ product: latest, qty: clampedQty });
          }

          const satisfied = areKitAccessoriesSatisfied(
            mapKitItemsForPricing(nextItems),
            accessoryRules,
          );

          if (qtyChanged || (state.accessoriesSelected && !satisfied)) {
            return withResetKitOptions(nextItems, state.autoAddedAccessories);
          }

          const prunedAutoAdded = state.autoAddedAccessories.filter((entry) =>
            nextItems.some((item) => item.product._id === entry.productId),
          );
          const autoAddedChanged =
            prunedAutoAdded.length !== state.autoAddedAccessories.length;

          if (!state.accessoriesSelected && (state.montaje || state.garantia)) {
            return {
              items: nextItems,
              autoAddedAccessories: prunedAutoAdded,
              montaje: false,
              garantia: false,
            };
          }

          return changed || autoAddedChanged
            ? { items: nextItems, autoAddedAccessories: prunedAutoAdded }
            : state;
        }),

      clearKit: () =>
        set({
          items: [],
          accessoriesSelected: false,
          autoAddedAccessories: [],
          montaje: false,
          garantia: false,
        }),
    }),
    {
      name: "solarkit-kit-draft-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        accessoriesSelected: state.accessoriesSelected,
        autoAddedAccessories: state.autoAddedAccessories,
        montaje: state.montaje,
        garantia: state.garantia,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<KitStoreState>;
        const items = Array.isArray(persisted.items)
          ? persisted.items
          : currentState.items;
        const montaje = Boolean(persisted.montaje);
        const garantia = montaje && Boolean(persisted.garantia);
        const accessoriesSelected =
          typeof persisted.accessoriesSelected === "boolean"
            ? persisted.accessoriesSelected
            : montaje;
        const autoAddedAccessories = Array.isArray(
          persisted.autoAddedAccessories,
        )
          ? persisted.autoAddedAccessories
          : [];

        return {
          ...currentState,
          items,
          accessoriesSelected,
          autoAddedAccessories,
          montaje: accessoriesSelected ? montaje : false,
          garantia: accessoriesSelected && montaje ? garantia : false,
        };
      },
    },
  ),
);
