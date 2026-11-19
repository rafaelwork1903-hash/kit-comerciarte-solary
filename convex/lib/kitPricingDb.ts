import type { MutationCtx, QueryCtx } from "../_generated/server";
import {
  DEFAULT_KIT_PRICING,
  sortMontajeTiers,
  type KitPricing,
} from "./pricing";

export const KIT_PRICING_KEY = "kitPricing";

/**
 * Read the singleton solar kit pricing document with deterministic tier sorting
 * and default fallback when not yet configured.
 */
export async function loadKitPricing(
  ctx: QueryCtx | MutationCtx,
): Promise<KitPricing> {
  const doc = await ctx.db
    .query("kitPricing")
    .withIndex("by_key", (q) => q.eq("key", KIT_PRICING_KEY))
    .unique();

  if (doc === null) {
    return DEFAULT_KIT_PRICING;
  }

  return {
    montajeTiers: sortMontajeTiers(doc.montajeTiers),
    montajeOverflowPrice: doc.montajeOverflowPrice,
    discountMode: doc.discountMode,
    discountValue: doc.discountValue,
  };
}
