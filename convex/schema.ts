import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const vUserRole = v.union(v.literal("client"), v.literal("admin"));

export const vProductType = v.union(
  v.literal("panel"),
  v.literal("inversor"),
  v.literal("bateria"),
  v.literal("controlador"),
  v.literal("accesorio"),
);

export const vOrderStatus = v.union(
  v.literal("pendiente"),
  v.literal("atendido"),
);

export const vMontajeMode = v.union(
  v.literal("fijo"),
  v.literal("porcentaje"),
);

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    ci: v.optional(v.string()),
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
    stock: v.number(),
    description: v.string(),
    photos: v.array(v.string()),
    active: v.boolean(),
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
      }),
    ),
    montaje: v.boolean(),
    montajeCost: v.number(),
    subtotal: v.number(),
    total: v.number(),
    status: vOrderStatus,
    createdAt: v.number(),
    clientOrderId: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_created_at", ["createdAt"])
    .index("by_status_and_created_at", ["status", "createdAt"])
    .index("by_user_and_client_order_id", ["userId", "clientOrderId"]),

  settings: defineTable({
    key: v.string(),
    mode: vMontajeMode,
    value: v.number(),
  }).index("by_key", ["key"]),
});
