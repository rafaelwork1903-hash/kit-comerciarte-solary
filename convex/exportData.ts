import { internalQuery } from "./_generated/server";

/**
 * Internal snapshot query used by scripts/export-data.ts for future Postgres migration.
 */
export const dumpAll = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [users, products, orders, settings] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("products").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("settings").collect(),
    ]);

    return {
      exportedAt: Date.now(),
      users,
      products,
      orders,
      settings,
    };
  },
});
