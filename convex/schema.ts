import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const vUserRole = v.union(v.literal("client"), v.literal("admin"));

/**
 * Product category key: one of the built-in types (`panel`, `inversor`,
 * `bateria`, `controlador`, `accesorio`) or the label of an admin category.
 * Validated against `categories` in the product mutations.
 */
export const vProductType = v.string();

export const vActiveOrderStatus = v.union(
  v.literal("pendiente"),
  v.literal("atendido"),
);

export const vOrderStatus = v.union(
  v.literal("pendiente"),
  v.literal("atendido"),
  v.literal("cancelado"),
);

/** Legacy montaje mode kept only so old `settings` documents stay valid. */
export const vMontajeMode = v.union(
  v.literal("fijo"),
  v.literal("porcentaje"),
);

/** Legacy kit discount mode kept only so old `kitPricing` documents stay valid. */
export const vDiscountMode = v.union(
  v.literal("fijo"),
  v.literal("porcentaje"),
);

/** Inverter voltage: "dual" works on both 110 V and 220 V. */
export const vInverterVoltage = v.union(
  v.literal("110"),
  v.literal("220"),
  v.literal("dual"),
);

export const vHouseVoltage = v.union(v.literal("110"), v.literal("220"));

/** Legacy panel-tier validator kept only so old `kitPricing` documents stay valid. */
export const vMontajeTier = v.object({
  maxPanels: v.number(),
  price: v.number(),
});

/** Product and quantity entry inside an admin-defined kit accessory rule. */
export const vKitAccessoryRuleItem = v.object({
  productId: v.id("products"),
  qty: v.number(),
});

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    ci: v.optional(v.string()),
    address: v.optional(v.string()),
    houseVoltage: v.optional(vHouseVoltage),
    image: v.optional(v.string()),
    role: vUserRole,
    profileCompleted: v.boolean(),
    passwordHash: v.optional(v.string()),
    salt: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  products: defineTable({
    name: v.string(),
    brand: v.string(),
    type: vProductType,
    wattage: v.number(),
    price: v.number(),
    /** Wholesale unit price used automatically when the order qualifies as a solar kit. */
    wholesalePrice: v.optional(v.number()),
    stock: v.number(),
    description: v.string(),
    photos: v.array(v.string()),
    active: v.boolean(),
    /** Inverters only: voltage used to charge the batteries from the grid. */
    inputVoltage: v.optional(vInverterVoltage),
    /** Inverters only: voltage delivered to the home. */
    outputVoltage: v.optional(vInverterVoltage),
  })
    .index("by_active", ["active"])
    .index("by_type", ["type"])
    .index("by_active_and_type", ["active", "type"]),

  orders: defineTable({
    userId: v.id("users"),
    items: v.array(
      v.object({
        productId: v.id("products"),
        name: v.string(),
        qty: v.number(),
        unitPrice: v.number(),
        type: v.optional(vProductType),
        wattage: v.optional(v.number()),
      }),
    ),
    montaje: v.boolean(),
    montajeCost: v.number(),
    subtotal: v.number(),
    total: v.number(),
    status: vOrderStatus,
    createdAt: v.number(),
    cancelledAt: v.optional(v.number()),
    clientOrderId: v.optional(v.string()),
    isKit: v.optional(v.boolean()),
    discount: v.optional(v.number()),
    discountPercentage: v.optional(v.number()),
    garantia: v.optional(v.boolean()),
    garantiaCost: v.optional(v.number()),
    deliveryAddress: v.optional(v.string()),
    houseVoltage: v.optional(vHouseVoltage),
  })
    .index("by_user", ["userId"])
    .index("by_created_at", ["createdAt"])
    .index("by_status_and_created_at", ["status", "createdAt"])
    .index("by_user_and_client_order_id", ["userId", "clientOrderId"]),

  /**
   * Legacy montaje setting (fixed/percentage). No longer read or seeded;
   * kept so existing documents remain valid and exportable.
   * Superseded by automatic 7% montaje in `convex/lib/pricing.ts`.
   */
  settings: defineTable({
    key: v.string(),
    mode: vMontajeMode,
    value: v.number(),
  }).index("by_key", ["key"]),

  /**
   * Legacy kit pricing singleton (panel-tiered montaje + manual discount fields).
   * No longer read or seeded; kept so existing documents remain valid and exportable.
   * Superseded by per-product `wholesalePrice` and automatic 7% montaje in `convex/lib/pricing.ts`.
   */
  kitPricing: defineTable({
    key: v.string(),
    montajeTiers: v.array(vMontajeTier),
    montajeOverflowPrice: v.number(),
    discountMode: v.optional(vDiscountMode),
    discountValue: v.optional(v.number()),
  }).index("by_key", ["key"]),

  /** Admin-created product categories (built-in ones live in code). */
  categories: defineTable({
    label: v.string(),
    hasWattage: v.boolean(),
  }).index("by_label", ["label"]),

  /**
   * Admin-defined rules mapping a solar kit's technical profile (inverter wattage
   * range and/or panel count range) to its corresponding accessories and
   * complementary components.
   */
  kitAccessoryRules: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    minInverterWattage: v.optional(v.number()),
    maxInverterWattage: v.optional(v.number()),
    minPanels: v.optional(v.number()),
    maxPanels: v.optional(v.number()),
    items: v.array(vKitAccessoryRuleItem),
    active: v.boolean(),
  }).index("by_active", ["active"]),
});
