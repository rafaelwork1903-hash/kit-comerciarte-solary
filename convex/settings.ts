import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { vMontajeMode } from "./schema";

const MONTAJE_KEY = "montaje";

/**
 * Get the current montaje pricing configuration (public for offline/kit calculation).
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
 * Create or update the montaje pricing configuration (admin only).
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
