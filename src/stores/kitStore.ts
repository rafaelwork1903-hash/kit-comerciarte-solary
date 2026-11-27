import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  calculateOrderTotals,
  hasComplementaryKitItems,
  isCoreKitProductType,
  isKitComposition,
  type KitAccessoryRuleSpec,
  type OrderTotals,
  type Product,
  type ProductId,
} from "@/lib/data";

export type KitItem = {
  product: Product;
  qty: number;
};

export type KitSummary = OrderTotals & {
  itemCount: number;
  lineCount: number;
};

type KitStoreState = {
  items: KitItem[];
  montaje: boolean;
  garantia: boolean;
  addProduct: (product: Product) => void;
  setQuantity: (productId: ProductId, qty: number) => void;
  removeProduct: (productId: ProductId) => void;
  applyKitAccessories: (
    accessories: KitItem[],
    previousRuleProductIds?: ProductId[],
  ) => void;
  removeKitAccessories: (productIds?: ProductId[]) => void;
  toggleMontaje: (enabled?: boolean) => void;
  toggleGarantia: (enabled?: boolean) => void;
  syncCatalogProducts: (products: Product[]) => void;
  clearKit: () => void;
};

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
): KitSummary {
  const totals = calculateOrderTotals({
    items: items.map((entry) => ({
      productId: entry.product._id,
      qty: entry.qty,
      unitPrice: entry.product.price,
      wholesalePrice: entry.product.wholesalePrice,
      wattage: entry.product.wattage,
      type: entry.product.type,
    })),
    montaje,
    garantia,
    accessoryRules,
  });

  const itemCount = items.reduce((sum, entry) => sum + entry.qty, 0);

  return {
    ...totals,
    itemCount,
    lineCount: items.length,
  };
}

function withItems(nextItems: KitItem[]) {
  const mapped = nextItems.map((entry) => ({
    type: entry.product.type,
    qty: entry.qty,
  }));
  // Comportamiento previo (desactivado): mantenía montaje/garantía en cualquier kit aunque no tuviera accesorios.
  // const stillKit = isKitComposition(mapped);
  const stillEligibleForMontaje =
    isKitComposition(mapped) && hasComplementaryKitItems(mapped);
  return stillEligibleForMontaje
    ? { items: nextItems }
    : { items: nextItems, montaje: false, garantia: false };
}

export const useKitStore = create<KitStoreState>()(
  persist(
    (set) => ({
      items: [],
      montaje: false,
      garantia: false,

      addProduct: (product) =>
        set((state) => {
          if (!product.active || product.stock <= 0) {
            return state;
          }

          const existingIndex = state.items.findIndex(
            (entry) => entry.product._id === product._id,
          );

          if (existingIndex === -1) {
            return {
              items: [...state.items, { product, qty: 1 }],
            };
          }

          const existing = state.items[existingIndex];
          const nextQty = Math.min(product.stock, existing.qty + 1);
          if (nextQty === existing.qty) {
            return state;
          }

          const nextItems = [...state.items];
          nextItems[existingIndex] = { product, qty: nextQty };
          return { items: nextItems };
        }),

      setQuantity: (productId, qty) =>
        set((state) => {
          const existingIndex = state.items.findIndex(
            (entry) => entry.product._id === productId,
          );
          if (existingIndex === -1) {
            return state;
          }

          const sanitizedQty = Math.floor(qty);
          if (sanitizedQty <= 0) {
            return withItems(
              state.items.filter((entry) => entry.product._id !== productId),
            );
          }

          const existing = state.items[existingIndex];
          const clampedQty = Math.min(existing.product.stock, sanitizedQty);
          if (clampedQty <= 0) {
            return withItems(
              state.items.filter((entry) => entry.product._id !== productId),
            );
          }

          const nextItems = [...state.items];
          nextItems[existingIndex] = { ...existing, qty: clampedQty };
          return { items: nextItems };
        }),

      removeProduct: (productId) =>
        set((state) =>
          withItems(
            state.items.filter((entry) => entry.product._id !== productId),
          ),
        ),

      applyKitAccessories: (accessories, previousRuleProductIds) =>
        set((state) => {
          const nextAccessoryIds = new Set(
            accessories.map((entry) => entry.product._id),
          );
          const staleIds = new Set(
            (previousRuleProductIds ?? []).filter(
              (id) => !nextAccessoryIds.has(id),
            ),
          );

          const nextItems = state.items.filter(
            (entry) => !staleIds.has(entry.product._id),
          );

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
            } else {
              const existing = nextItems[existingIndex];
              nextItems[existingIndex] = {
                product,
                qty: Math.max(existing.qty, clampedQty),
              };
            }
          }

          return withItems(nextItems);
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
            montaje: false,
            garantia: false,
          };
        }),

      toggleMontaje: (enabled) =>
        set((state) => {
          const mapped = state.items.map((entry) => ({
            type: entry.product.type,
            qty: entry.qty,
          }));
          // Comportamiento previo (desactivado): permitía activar montaje en cualquier kit sin exigir accesorios.
          // if (!isKitComposition(mapped)) { return { montaje: false, garantia: false }; }
          if (!isKitComposition(mapped) || !hasComplementaryKitItems(mapped)) {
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
          if (!state.montaje) {
            return { garantia: false };
          }
          const nextGarantia =
            typeof enabled === "boolean" ? enabled : !state.garantia;
          return { garantia: nextGarantia };
        }),

      syncCatalogProducts: (products) =>
        set((state) => {
          if (state.items.length === 0) {
            return state;
          }

          const byId = new Map(products.map((product) => [product._id, product]));
          let changed = false;
          const nextItems: KitItem[] = [];

          for (const entry of state.items) {
            const latest = byId.get(entry.product._id);
            if (!latest || !latest.active || latest.stock <= 0) {
              changed = true;
              continue;
            }
            const clampedQty = Math.min(entry.qty, latest.stock);
            if (clampedQty !== entry.qty || latest !== entry.product) {
              changed = true;
            }
            nextItems.push({ product: latest, qty: clampedQty });
          }

          return changed ? withItems(nextItems) : state;
        }),

      clearKit: () => set({ items: [], montaje: false, garantia: false }),
    }),
    {
      name: "solarkit-kit-draft-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        montaje: state.montaje,
        garantia: state.garantia,
      }),
    },
  ),
);
