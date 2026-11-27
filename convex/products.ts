import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import {
  isCoreKitProductType,
  SYSTEM_CATEGORIES,
  type CategoryDefinition,
} from "./lib/pricing";
import {
  vInverterVoltage,
  vKitAccessoryRuleItem,
  vProductType,
} from "./schema";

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
      existing.wholesalePrice !== undefined
    ) {
      validateWholesalePrice(existing.wholesalePrice, nextRetailPrice);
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

    const accessoryRules = await ctx.db.query("kitAccessoryRules").collect();
    const referencingRule = accessoryRules.find((rule) =>
      rule.items.some((item) => item.productId === args.productId),
    );
    if (referencingRule) {
      throw new ConvexError({
        code: "PRODUCT_IN_USE",
        message: `No puedes eliminar "${existing.name}" porque está asociado a la regla de accesorios "${referencingRule.name}". Quítalo de esa regla primero.`,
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

function validatePositiveInteger(value: number, fieldLabel: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `${fieldLabel} debe ser un número entero mayor o igual a 1`,
    });
  }
  return value;
}

function validateKitAccessoryRuleBounds(bounds: {
  minInverterWattage?: number;
  maxInverterWattage?: number;
  minPanels?: number;
  maxPanels?: number;
}): {
  minInverterWattage?: number;
  maxInverterWattage?: number;
  minPanels?: number;
  maxPanels?: number;
} {
  const minInverterWattage =
    bounds.minInverterWattage !== undefined
      ? validateNonNegativeNumber(
          bounds.minInverterWattage,
          "El wataje mínimo del inversor",
        )
      : undefined;
  const maxInverterWattage =
    bounds.maxInverterWattage !== undefined
      ? validateNonNegativeNumber(
          bounds.maxInverterWattage,
          "El wataje máximo del inversor",
        )
      : undefined;

  if (
    minInverterWattage !== undefined &&
    maxInverterWattage !== undefined &&
    maxInverterWattage < minInverterWattage
  ) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message:
        "El wataje máximo del inversor debe ser mayor o igual al wataje mínimo",
    });
  }

  const minPanels =
    bounds.minPanels !== undefined
      ? validatePositiveInteger(
          bounds.minPanels,
          "La cantidad mínima de paneles",
        )
      : undefined;
  const maxPanels =
    bounds.maxPanels !== undefined
      ? validatePositiveInteger(
          bounds.maxPanels,
          "La cantidad máxima de paneles",
        )
      : undefined;

  if (
    minPanels !== undefined &&
    maxPanels !== undefined &&
    maxPanels < minPanels
  ) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message:
        "La cantidad máxima de paneles debe ser mayor o igual a la mínima",
    });
  }

  return {
    minInverterWattage,
    maxInverterWattage,
    minPanels,
    maxPanels,
  };
}

async function normalizeKitAccessoryRuleItems(
  ctx: MutationCtx,
  items: Array<{ productId: Id<"products">; qty: number }>,
): Promise<Array<{ productId: Id<"products">; qty: number }>> {
  if (items.length === 0) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message:
        "La regla debe incluir al menos un accesorio o componente complementario",
    });
  }

  const qtyByProduct = new Map<Id<"products">, number>();
  for (const item of items) {
    const validQty = validatePositiveInteger(
      item.qty,
      "La cantidad de cada accesorio",
    );
    qtyByProduct.set(
      item.productId,
      (qtyByProduct.get(item.productId) ?? 0) + validQty,
    );
  }

  const normalized: Array<{ productId: Id<"products">; qty: number }> = [];
  for (const [productId, qty] of qtyByProduct.entries()) {
    const product = await ctx.db.get("products", productId);
    if (product === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Uno de los accesorios seleccionados no existe en el inventario",
      });
    }
    if (isCoreKitProductType(product.type)) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message:
          "Los paneles, inversores y baterías forman la base del kit; selecciona accesorios o componentes complementarios",
      });
    }
    normalized.push({ productId, qty });
  }

  return normalized;
}

/**
 * List active kit accessory rules for shoppers and offline catalog caching.
 */
export const listActiveKitAccessoryRules = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("kitAccessoryRules")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
  },
});

/**
 * List all kit accessory rules (active and inactive) for the admin management panel.
 */
export const listAllKitAccessoryRules = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("kitAccessoryRules").order("desc").collect();
  },
});

/**
 * Create a new kit accessory rule (admin only).
 */
export const createKitAccessoryRule = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    minInverterWattage: v.optional(v.number()),
    maxInverterWattage: v.optional(v.number()),
    minPanels: v.optional(v.number()),
    maxPanels: v.optional(v.number()),
    items: v.array(vKitAccessoryRuleItem),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const name = validateNonEmptyText(args.name, "El nombre de la regla");
    const description = args.description?.trim() || undefined;
    const bounds = validateKitAccessoryRuleBounds({
      minInverterWattage: args.minInverterWattage,
      maxInverterWattage: args.maxInverterWattage,
      minPanels: args.minPanels,
      maxPanels: args.maxPanels,
    });
    const items = await normalizeKitAccessoryRuleItems(ctx, args.items);

    const ruleId = await ctx.db.insert("kitAccessoryRules", {
      name,
      ...(description !== undefined ? { description } : {}),
      ...(bounds.minInverterWattage !== undefined
        ? { minInverterWattage: bounds.minInverterWattage }
        : {}),
      ...(bounds.maxInverterWattage !== undefined
        ? { maxInverterWattage: bounds.maxInverterWattage }
        : {}),
      ...(bounds.minPanels !== undefined ? { minPanels: bounds.minPanels } : {}),
      ...(bounds.maxPanels !== undefined ? { maxPanels: bounds.maxPanels } : {}),
      items,
      active: args.active ?? true,
    });

    return await ctx.db.get("kitAccessoryRules", ruleId);
  },
});

/**
 * Update an existing kit accessory rule (admin only).
 * Pass `null` on optional numeric bounds or description to clear them.
 */
export const updateKitAccessoryRule = mutation({
  args: {
    ruleId: v.id("kitAccessoryRules"),
    name: v.optional(v.string()),
    description: v.optional(v.union(v.string(), v.null())),
    minInverterWattage: v.optional(v.union(v.number(), v.null())),
    maxInverterWattage: v.optional(v.union(v.number(), v.null())),
    minPanels: v.optional(v.union(v.number(), v.null())),
    maxPanels: v.optional(v.union(v.number(), v.null())),
    items: v.optional(v.array(vKitAccessoryRuleItem)),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("kitAccessoryRules", args.ruleId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Regla de accesorios no encontrada",
      });
    }

    const nextMinInverterWattage =
      args.minInverterWattage === null
        ? undefined
        : (args.minInverterWattage ?? existing.minInverterWattage);
    const nextMaxInverterWattage =
      args.maxInverterWattage === null
        ? undefined
        : (args.maxInverterWattage ?? existing.maxInverterWattage);
    const nextMinPanels =
      args.minPanels === null
        ? undefined
        : (args.minPanels ?? existing.minPanels);
    const nextMaxPanels =
      args.maxPanels === null
        ? undefined
        : (args.maxPanels ?? existing.maxPanels);

    const bounds = validateKitAccessoryRuleBounds({
      minInverterWattage: nextMinInverterWattage,
      maxInverterWattage: nextMaxInverterWattage,
      minPanels: nextMinPanels,
      maxPanels: nextMaxPanels,
    });

    const patch: Partial<
      Omit<Doc<"kitAccessoryRules">, "_id" | "_creationTime">
    > = {
      minInverterWattage: bounds.minInverterWattage,
      maxInverterWattage: bounds.maxInverterWattage,
      minPanels: bounds.minPanels,
      maxPanels: bounds.maxPanels,
    };

    if (args.name !== undefined) {
      patch.name = validateNonEmptyText(args.name, "El nombre de la regla");
    }
    if (args.description !== undefined) {
      const trimmedDesc =
        args.description === null ? "" : args.description.trim();
      patch.description = trimmedDesc.length > 0 ? trimmedDesc : undefined;
    }
    if (args.items !== undefined) {
      patch.items = await normalizeKitAccessoryRuleItems(ctx, args.items);
    }
    if (args.active !== undefined) {
      patch.active = args.active;
    }

    await ctx.db.patch("kitAccessoryRules", args.ruleId, patch);
    return await ctx.db.get("kitAccessoryRules", args.ruleId);
  },
});

/**
 * Activate or deactivate a kit accessory rule (admin only).
 */
export const toggleKitAccessoryRuleActive = mutation({
  args: {
    ruleId: v.id("kitAccessoryRules"),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("kitAccessoryRules", args.ruleId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Regla de accesorios no encontrada",
      });
    }

    await ctx.db.patch("kitAccessoryRules", args.ruleId, {
      active: args.active,
    });
    return await ctx.db.get("kitAccessoryRules", args.ruleId);
  },
});

/**
 * Remove a kit accessory rule permanently (admin only).
 */
export const removeKitAccessoryRule = mutation({
  args: {
    ruleId: v.id("kitAccessoryRules"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get("kitAccessoryRules", args.ruleId);
    if (existing === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Regla de accesorios no encontrada",
      });
    }

    await ctx.db.delete("kitAccessoryRules", args.ruleId);
    return null;
  },
});
