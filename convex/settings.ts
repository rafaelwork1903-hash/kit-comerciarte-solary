import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { KIT_PRICING_KEY, loadKitPricing } from "./lib/kitPricingDb";
import {
  sortMontajeTiers,
  validateKitPricing,
  type KitPricing,
} from "./lib/pricing";
import { vDiscountMode, vMontajeTier } from "./schema";

/**
 * Get the current solar kit pricing configuration (montaje tiers by panel count + kit discount).
 * Public so the client can cache and compute kit totals offline.
 */
export const getKitPricing = query({
  args: {},
  handler: async (ctx): Promise<KitPricing & { key: string }> => {
    const pricing = await loadKitPricing(ctx);
    return {
      key: KIT_PRICING_KEY,
      ...pricing,
    };
  },
});

/**
 * Create or update the solar kit pricing configuration (admin only).
 */
export const updateKitPricing = mutation({
  args: {
    montajeTiers: v.array(vMontajeTier),
    montajeOverflowPrice: v.number(),
    discountMode: vDiscountMode,
    discountValue: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const validationError = validateKitPricing(args);
    if (validationError !== null) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: validationError,
      });
    }

    const payload = {
      montajeTiers: sortMontajeTiers(args.montajeTiers),
      montajeOverflowPrice: args.montajeOverflowPrice,
      discountMode: args.discountMode,
      discountValue: args.discountValue,
    };

    const existing = await ctx.db
      .query("kitPricing")
      .withIndex("by_key", (q) => q.eq("key", KIT_PRICING_KEY))
      .unique();

    if (existing === null) {
      const id = await ctx.db.insert("kitPricing", {
        key: KIT_PRICING_KEY,
        ...payload,
      });
      return await ctx.db.get("kitPricing", id);
    }

    await ctx.db.patch("kitPricing", existing._id, payload);
    return await ctx.db.get("kitPricing", existing._id);
  },
});
