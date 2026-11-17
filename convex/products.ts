import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { vProductType } from "./schema";

function validateNonEmptyText(value: string, fieldLabel: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `${fieldLabel} no puede estar vacío`,
    });
  }
  return trimmed;
}

function validateNonNegativeNumber(value: number, fieldLabel: string): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `${fieldLabel} debe ser un número mayor o igual a 0`,
    });
  }
  return value;
}

function validateStock(value: number): number {
  if (!Number.isInteger(value) || value < 0) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: "El stock debe ser un número entero mayor o igual a 0",
    });
  }
  return value;
}

function normalizePhotos(photos: string[]): string[] {
  return photos.map((url) => url.trim()).filter((url) => url.length > 0);
}

/**
 * List active catalog products for clients, optionally filtered by product type.
 */
export const listActive = query({
  args: {
    type: v.optional(vProductType),
  },
  handler: async (ctx, args) => {
    const productType = args.type;
    if (productType !== undefined) {
      return await ctx.db
        .query("products")
        .withIndex("by_active_and_type", (q) =>
          q.eq("active", true).eq("type", productType),
        )
        .collect();
    }

    return await ctx.db
      .query("products")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
  },
});

/**
 * List all inventory products (active and inactive) for the admin dashboard.
 */
export const listAll = query({
  args: {
    type: v.optional(vProductType),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const productType = args.type;
    if (productType !== undefined) {
      return await ctx.db
        .query("products")
        .withIndex("by_type", (q) => q.eq("type", productType))
        .order("desc")
        .collect();
    }

    return await ctx.db.query("products").order("desc").collect();
  },
});

/**
 * Fetch a single product by ID. Inactive products are only visible to admins.
 */
export const getById = query({
  args: {
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    const product = await ctx.db.get("products", args.productId);
    if (product === null) {
      return null;
    }

    if (product.active) {
      return product;
    }

    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    const user = await ctx.db.get("users", userId);
    if (user?.role !== "admin") {
      return null;
    }

    return product;
  },
});

/**
 * Create a new product in inventory (admin only).
 */
export const create = mutation({
  args: {
    name: v.string(),
    brand: v.string(),
    type: vProductType,
    wattage: v.number(),
    price: v.number(),
    stock: v.number(),
    description: v.string(),
    photos: v.array(v.string()),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const productId = await ctx.db.insert("products", {
      name: validateNonEmptyText(args.name, "El nombre"),
      brand: validateNonEmptyText(args.brand, "La marca"),
      type: args.type,
      wattage: validateNonNegativeNumber(args.wattage, "El wataje"),
      price: validateNonNegativeNumber(args.price, "El precio"),
      stock: validateStock(args.stock),
      description: args.description.trim(),
      photos: normalizePhotos(args.photos),
      active: args.active ?? true,
    });

    return await ctx.db.get("products", productId);
  },
});

/**
 * Update an existing product in inventory (admin only).
 */
export const update = mutation({
  args: {
    productId: v.id("products"),
    name: v.optional(v.string()),
    brand: v.optional(v.string()),
    type: v.optional(vProductType),
    wattage: v.optional(v.number()),
    price: v.optional(v.number()),
    stock: v.optional(v.number()),
    description: v.optional(v.string()),
    photos: v.optional(v.array(v.string())),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("products", args.productId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Producto no encontrado",
      });
    }

    const patch: Partial<typeof existing> = {};
    if (args.name !== undefined) {
      patch.name = validateNonEmptyText(args.name, "El nombre");
    }
    if (args.brand !== undefined) {
      patch.brand = validateNonEmptyText(args.brand, "La marca");
    }
    if (args.type !== undefined) {
      patch.type = args.type;
    }
    if (args.wattage !== undefined) {
      patch.wattage = validateNonNegativeNumber(args.wattage, "El wataje");
    }
    if (args.price !== undefined) {
      patch.price = validateNonNegativeNumber(args.price, "El precio");
    }
    if (args.stock !== undefined) {
      patch.stock = validateStock(args.stock);
    }
    if (args.description !== undefined) {
      patch.description = args.description.trim();
    }
    if (args.photos !== undefined) {
      patch.photos = normalizePhotos(args.photos);
    }
    if (args.active !== undefined) {
      patch.active = args.active;
    }

    await ctx.db.patch("products", args.productId, patch);
    return await ctx.db.get("products", args.productId);
  },
});

/**
 * Toggle or set whether a product is active in the catalog (admin only).
 */
export const toggleActive = mutation({
  args: {
    productId: v.id("products"),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("products", args.productId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Producto no encontrado",
      });
    }

    await ctx.db.patch("products", args.productId, { active: args.active });
    return await ctx.db.get("products", args.productId);
  },
});

/**
 * Delete a product from inventory (admin only).
 */
export const remove = mutation({
  args: {
    productId: v.id("products"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("products", args.productId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Producto no encontrado",
      });
    }

    await ctx.db.delete("products", args.productId);
    return null;
  },
});

/**
 * Generate a short-lived upload URL for product photography (admin only).
 */
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Resolve a Convex storage ID into a public URL for product photos (admin only).
 */
export const getStorageUrl = mutation({
  args: {
    storageId: v.id("_storage"),
  },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.storage.getUrl(args.storageId);
  },
});
