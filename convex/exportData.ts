import { internalQuery } from "./_generated/server";

/**
 * Internal snapshot query used by scripts/export-data.ts for future Postgres migration.
 */
export const dumpAll = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [
      users,
      products,
      orders,
      settings,
      kitPricing,
      categories,
      kitAccessoryRules,
    ] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("products").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("settings").collect(),
      ctx.db.query("kitPricing").collect(),
      ctx.db.query("categories").collect(),
      ctx.db.query("kitAccessoryRules").collect(),
    ]);

    return {
      exportedAt: Date.now(),
      users,
      products,
      orders,
      settings,
      kitPricing,
      categories,
      kitAccessoryRules,
    };
  },
});
