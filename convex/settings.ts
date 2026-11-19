import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import {
  DEFAULT_KIT_PRICING,
  sortMontajeTiers,
  validateKitPricing,
  type KitPricing,
} from "./lib/pricing";
import { vDiscountMode, vMontajeMode, vMontajeTier } from "./schema";

const MONTAJE_KEY = "montaje";
const KIT_PRICING_KEY = "kitPricing";

/**
 * Get the current solar kit pricing configuration (montaje tiers by panel count + kit discount).
 * Public so the client can cache and compute kit totals offline.
 */
export const getKitPricing = query({
  args: {},
  handler: async (ctx): Promise<KitPricing & { key: string }> => {
    const doc = await ctx.db
      .query("kitPricing")
      .withIndex("by_key", (q) => q.eq("key", KIT_PRICING_KEY))
      .unique();

    if (doc === null) {
      return {
        key: KIT_PRICING_KEY,
        ...DEFAULT_KIT_PRICING,
      };
    }

    return {
      key: KIT_PRICING_KEY,
      montajeTiers: sortMontajeTiers(doc.montajeTiers),
      montajeOverflowPrice: doc.montajeOverflowPrice,
      discountMode: doc.discountMode,
      discountValue: doc.discountValue,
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

    const normalizedTiers = sortMontajeTiers(args.montajeTiers);

    const existing = await ctx.db
      .query("kitPricing")
      .withIndex("by_key", (q) => q.eq("key", KIT_PRICING_KEY))
      .unique();

    if (existing === null) {
      const id = await ctx.db.insert("kitPricing", {
        key: KIT_PRICING_KEY,
        montajeTiers: normalizedTiers,
        montajeOverflowPrice: args.montajeOverflowPrice,
        discountMode: args.discountMode,
        discountValue: args.discountValue,
      });
      return await ctx.db.get("kitPricing", id);
    }

    await ctx.db.patch("kitPricing", existing._id, {
      montajeTiers: normalizedTiers,
      montajeOverflowPrice: args.montajeOverflowPrice,
      discountMode: args.discountMode,
      discountValue: args.discountValue,
    });
    return await ctx.db.get("kitPricing", existing._id);
  },
});

/**
 * Legacy montaje query kept for backward compatibility with older clients.
 */
export const getMontaje = query({
  args: {},
  handler: async (ctx) => {
    const doc = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", MONTAJE_KEY))
      .unique();

    return {
      key: MONTAJE_KEY,
      mode: doc?.mode ?? ("fijo" as const),
      value: doc?.value ?? 0,
    };
  },
});

/**
 * Legacy montaje mutation kept for backward compatibility.
 */
export const updateMontaje = mutation({
  args: {
    mode: vMontajeMode,
    value: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    if (!Number.isFinite(args.value) || args.value < 0) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "El costo de montaje debe ser mayor o igual a 0",
      });
    }

    if (args.mode === "porcentaje" && args.value > 100) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "El porcentaje de montaje no puede superar 100%",
      });
    }

    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", MONTAJE_KEY))
      .unique();

    if (existing === null) {
      const id = await ctx.db.insert("settings", {
        key: MONTAJE_KEY,
        mode: args.mode,
        value: args.value,
      });
      return await ctx.db.get("settings", id);
    }

    await ctx.db.patch("settings", existing._id, {
      mode: args.mode,
      value: args.value,
    });
    return await ctx.db.get("settings", existing._id);
  },
});
