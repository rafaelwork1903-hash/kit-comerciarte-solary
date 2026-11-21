import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import {
  SYSTEM_CATEGORIES,
  type CategoryDefinition,
} from "./lib/pricing";
import { vInverterVoltage, vProductType } from "./schema";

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

function validateWholesalePrice(
  wholesalePrice: number,
  retailPrice: number,
): number {
  const validWholesale = validateNonNegativeNumber(
    wholesalePrice,
    "El precio mayorista",
  );
  if (validWholesale > retailPrice) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message:
        "El precio mayorista no puede ser mayor que el precio minorista",
    });
  }
  return validWholesale;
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

async function resolveCategoryDefinition(
  ctx: QueryCtx | MutationCtx,
  typeKey: string,
): Promise<CategoryDefinition> {
  const trimmedKey = typeKey.trim();
  const systemMatch = SYSTEM_CATEGORIES.find((cat) => cat.key === trimmedKey);
  if (systemMatch) {
    return systemMatch;
  }

  const customDoc = await ctx.db
    .query("categories")
    .withIndex("by_label", (q) => q.eq("label", trimmedKey))
    .unique();

  if (customDoc === null) {
    throw new ConvexError({
      code: "INVALID_CATEGORY",
      message: `La categoría "${trimmedKey}" no existe. Créala primero en el panel.`,
    });
  }

  return {
    key: customDoc.label,
    label: customDoc.label,
    singular: customDoc.label,
    hasWattage: customDoc.hasWattage,
    system: false,
  };
}

/**
 * List all available product categories (built-in + custom admin categories).
 */
export const listCategories = query({
  args: {},
  handler: async (ctx): Promise<CategoryDefinition[]> => {
    const customDocs = await ctx.db.query("categories").collect();
    const customCategories: CategoryDefinition[] = customDocs.map((doc) => ({
      key: doc.label,
      label: doc.label,
      singular: doc.label,
      hasWattage: doc.hasWattage,
      system: false,
    }));

    return [...SYSTEM_CATEGORIES, ...customCategories];
  },
});

/**
 * Create a new custom product category (admin only).
 */
export const createCategory = mutation({
  args: {
    label: v.string(),
    hasWattage: v.boolean(),
  },
  handler: async (ctx, args): Promise<CategoryDefinition> => {
    await requireAdmin(ctx);

    const label = args.label.trim();
    if (label.length < 2) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "El nombre de la categoría debe tener al menos 2 caracteres",
      });
    }

    const lower = label.toLowerCase();
    const systemCollision = SYSTEM_CATEGORIES.some(
      (cat) =>
        cat.key.toLowerCase() === lower ||
        cat.label.toLowerCase() === lower ||
        cat.singular.toLowerCase() === lower,
    );
    if (systemCollision) {
      throw new ConvexError({
        code: "CATEGORY_EXISTS",
        message: "Ya existe una categoría base con ese nombre",
      });
    }

    const allCustom = await ctx.db.query("categories").collect();
    const customCollision = allCustom.some(
      (doc) => doc.label.toLowerCase() === lower,
    );
    if (customCollision) {
      throw new ConvexError({
        code: "CATEGORY_EXISTS",
        message: "Ya existe una categoría con ese nombre",
      });
    }

    await ctx.db.insert("categories", {
      label,
      hasWattage: args.hasWattage,
    });

    return {
      key: label,
      label,
      singular: label,
      hasWattage: args.hasWattage,
      system: false,
    };
  },
});

/**
 * Remove a custom product category when no inventory items depend on it (admin only).
 */
export const removeCategory = mutation({
  args: {
    label: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const label = args.label.trim();
    const existing = await ctx.db
      .query("categories")
      .withIndex("by_label", (q) => q.eq("label", label))
      .unique();

    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Categoría personalizada no encontrada",
      });
    }

    const productUsingCategory = await ctx.db
      .query("products")
      .withIndex("by_type", (q) => q.eq("type", label))
      .first();

    if (productUsingCategory !== null) {
      throw new ConvexError({
        code: "CATEGORY_IN_USE",
        message: `No puedes eliminar "${label}" porque hay equipos asignados a esta categoría`,
      });
    }

    await ctx.db.delete("categories", existing._id);
    return null;
  },
});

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
    wholesalePrice: v.optional(v.number()),
    stock: v.number(),
    description: v.string(),
    photos: v.array(v.string()),
    active: v.optional(v.boolean()),
    inputVoltage: v.optional(vInverterVoltage),
    outputVoltage: v.optional(vInverterVoltage),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const category = await resolveCategoryDefinition(ctx, args.type);
    const effectiveWattage = category.hasWattage
      ? validateNonNegativeNumber(args.wattage, "El wataje")
      : 0;
    const isInverter = category.key === "inversor";
    const retailPrice = validateNonNegativeNumber(args.price, "El precio");
    const wholesalePrice =
      args.wholesalePrice !== undefined
        ? validateWholesalePrice(args.wholesalePrice, retailPrice)
        : retailPrice;

    const productId = await ctx.db.insert("products", {
      name: validateNonEmptyText(args.name, "El nombre"),
      brand: validateNonEmptyText(args.brand, "La marca"),
      type: category.key,
      wattage: effectiveWattage,
      price: retailPrice,
      wholesalePrice,
      stock: validateStock(args.stock),
      description: args.description.trim(),
      photos: normalizePhotos(args.photos),
      active: args.active ?? true,
      ...(isInverter && args.inputVoltage !== undefined
        ? { inputVoltage: args.inputVoltage }
        : {}),
      ...(isInverter && args.outputVoltage !== undefined
        ? { outputVoltage: args.outputVoltage }
        : {}),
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
    wholesalePrice: v.optional(v.number()),
    stock: v.optional(v.number()),
    description: v.optional(v.string()),
    photos: v.optional(v.array(v.string())),
    active: v.optional(v.boolean()),
    inputVoltage: v.optional(vInverterVoltage),
    outputVoltage: v.optional(vInverterVoltage),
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

    const nextType = args.type ?? existing.type;
    const category = await resolveCategoryDefinition(ctx, nextType);
    const isInverter = category.key === "inversor";

    const patch: Partial<Omit<Doc<"products">, "_id" | "_creationTime">> = {};

    if (args.name !== undefined) {
      patch.name = validateNonEmptyText(args.name, "El nombre");
    }
    if (args.brand !== undefined) {
      patch.brand = validateNonEmptyText(args.brand, "La marca");
    }
    if (args.type !== undefined) {
      patch.type = category.key;
    }
    if (!category.hasWattage) {
      patch.wattage = 0;
    } else if (args.wattage !== undefined) {
      patch.wattage = validateNonNegativeNumber(args.wattage, "El wataje");
    }
    const nextRetailPrice =
      args.price !== undefined
        ? validateNonNegativeNumber(args.price, "El precio")
        : existing.price;
    if (args.price !== undefined) {
      patch.price = nextRetailPrice;
    }
    if (args.wholesalePrice !== undefined) {
      patch.wholesalePrice = validateWholesalePrice(
        args.wholesalePrice,
        nextRetailPrice,
      );
    } else if (
      args.price !== undefined &&
      existing.wholesalePrice !== undefined &&
      existing.wholesalePrice > nextRetailPrice
    ) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message:
          "El precio mayorista no puede ser mayor que el precio minorista",
      });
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
    if (!isInverter) {
      patch.inputVoltage = undefined;
      patch.outputVoltage = undefined;
    } else {
      if (args.inputVoltage !== undefined) {
        patch.inputVoltage = args.inputVoltage;
      }
      if (args.outputVoltage !== undefined) {
        patch.outputVoltage = args.outputVoltage;
      }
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
 * Generate a short-lived Convex Storage upload URL for product photos (admin only).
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
