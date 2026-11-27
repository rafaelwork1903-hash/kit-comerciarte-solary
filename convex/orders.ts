import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin, requireAuthUser } from "./lib/auth";
import {
  buildVoltageConflictMessage,
  calculateOrderTotals,
  findVoltageConflicts,
  type InverterVoltage,
  type KitAccessoryRuleSpec,
  type PricedKitItem,
} from "./lib/pricing";
import { vActiveOrderStatus, vOrderStatus } from "./schema";

/**
 * Return ordered item quantities back to each product's stock inside the same
 * ACID mutation. Silently skips products that were removed from inventory.
 */
async function restoreOrderStock(
  ctx: MutationCtx,
  items: Array<{ productId: Id<"products">; qty: number }>,
): Promise<void> {
  const qtyByProduct = new Map<Id<"products">, number>();
  for (const item of items) {
    if (Number.isInteger(item.qty) && item.qty > 0) {
      qtyByProduct.set(
        item.productId,
        (qtyByProduct.get(item.productId) ?? 0) + item.qty,
      );
    }
  }

  for (const [productId, qty] of qtyByProduct.entries()) {
    const product = await ctx.db.get("products", productId);
    if (product !== null) {
      await ctx.db.patch("products", productId, {
        stock: product.stock + qty,
      });
    }
  }
}

/**
 * Create a new order for the authenticated client with server-validated prices,
 * stock verification/decrement, voltage compatibility guard, kit detection,
 * automatic wholesale kit discount, 7% montaje, and 5% warranty calculation.
 */
export const create = mutation({
  args: {
    items: v.array(
      v.object({
        productId: v.id("products"),
        qty: v.number(),
      }),
    ),
    montaje: v.boolean(),
    garantia: v.optional(v.boolean()),
    clientOrderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    if (
      !user.profileCompleted ||
      !user.address ||
      user.address.trim().length === 0 ||
      !user.houseVoltage
    ) {
      throw new ConvexError({
        code: "PROFILE_INCOMPLETE",
        message:
          "Completa tus datos de contacto, dirección y voltaje de tu vivienda antes de confirmar el pedido",
      });
    }

    const clientOrderId = args.clientOrderId?.trim() || undefined;
    if (clientOrderId !== undefined) {
      const existingOrder = await ctx.db
        .query("orders")
        .withIndex("by_user_and_client_order_id", (q) =>
          q.eq("userId", user._id).eq("clientOrderId", clientOrderId),
        )
        .unique();

      if (existingOrder !== null) {
        return existingOrder;
      }
    }

    if (args.items.length === 0) {
      throw new ConvexError({
        code: "EMPTY_ORDER",
        message: "El pedido debe incluir al menos un producto",
      });
    }

    const requestedByProduct = new Map<Id<"products">, number>();
    for (const item of args.items) {
      if (!Number.isInteger(item.qty) || item.qty <= 0) {
        throw new ConvexError({
          code: "INVALID_QUANTITY",
          message: "La cantidad de cada producto debe ser un entero positivo",
        });
      }
      requestedByProduct.set(
        item.productId,
        (requestedByProduct.get(item.productId) ?? 0) + item.qty,
      );
    }

    const resolvedItems: Array<{
      productId: Id<"products">;
      name: string;
      qty: number;
      unitPrice: number;
      type: string;
      wattage: number;
    }> = [];
    const pricingItems: PricedKitItem[] = [];
    const voltageInspectionItems: Array<{
      name: string;
      type: string;
      inputVoltage?: InverterVoltage;
      outputVoltage?: InverterVoltage;
    }> = [];
    const stockUpdates: Array<{ productId: Id<"products">; nextStock: number }> =
      [];

    for (const [productId, qty] of requestedByProduct.entries()) {
      const product = await ctx.db.get("products", productId);
      if (product === null || !product.active) {
        throw new ConvexError({
          code: "PRODUCT_UNAVAILABLE",
          message: "Uno de los productos seleccionados ya no está disponible",
          productId,
        });
      }

      if (product.stock < qty) {
        throw new ConvexError({
          code: "INSUFFICIENT_STOCK",
          message: `Stock insuficiente para ${product.name}`,
          productId,
          availableStock: product.stock,
        });
      }

      resolvedItems.push({
        productId: product._id,
        name: product.name,
        qty,
        unitPrice: product.price,
        type: product.type,
        wattage: product.wattage,
      });
      pricingItems.push({
        productId: product._id,
        qty,
        unitPrice: product.price,
        wholesalePrice: product.wholesalePrice,
        type: product.type,
        wattage: product.wattage,
      });
      voltageInspectionItems.push({
        name: product.name,
        type: product.type,
        inputVoltage: product.inputVoltage,
        outputVoltage: product.outputVoltage,
      });
      stockUpdates.push({
        productId: product._id,
        nextStock: product.stock - qty,
      });
    }

    const voltageConflicts = findVoltageConflicts(
      voltageInspectionItems,
      user.houseVoltage,
    );
    if (voltageConflicts.length > 0) {
      throw new ConvexError({
        code: "VOLTAGE_INCOMPATIBLE",
        message: buildVoltageConflictMessage(voltageConflicts),
      });
    }

    const rawActiveRules = await ctx.db
      .query("kitAccessoryRules")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    const activeAccessoryRules: KitAccessoryRuleSpec[] = [];
    for (const rule of rawActiveRules) {
      const validRuleItems: Array<{ productId: string; qty: number }> = [];
      for (const ruleItem of rule.items) {
        const ruleProduct = await ctx.db.get("products", ruleItem.productId);
        if (ruleProduct !== null && ruleProduct.active) {
          validRuleItems.push({
            productId: ruleItem.productId,
            qty: ruleItem.qty,
          });
        }
      }
      if (validRuleItems.length > 0) {
        activeAccessoryRules.push({
          _id: rule._id,
          name: rule.name,
          description: rule.description,
          minInverterWattage: rule.minInverterWattage,
          maxInverterWattage: rule.maxInverterWattage,
          minPanels: rule.minPanels,
          maxPanels: rule.maxPanels,
          items: validRuleItems,
          active: rule.active,
        });
      }
    }

    const totals = calculateOrderTotals({
      items: pricingItems,
      montaje: args.montaje,
      garantia: args.garantia === true,
      accessoryRules: activeAccessoryRules,
    });

    for (const update of stockUpdates) {
      await ctx.db.patch("products", update.productId, {
        stock: update.nextStock,
      });
    }

    const orderId = await ctx.db.insert("orders", {
      userId: user._id,
      items: resolvedItems,
      montaje: totals.montajeApplied,
      montajeCost: totals.montajeCost,
      garantia: totals.garantiaApplied,
      garantiaCost: totals.garantiaCost,
      discount: totals.discount,
      discountPercentage: totals.discountPercentage,
      isKit: totals.isKit,
      subtotal: totals.subtotal,
      total: totals.total,
      status: "pendiente",
      createdAt: Date.now(),
      deliveryAddress: user.address,
      houseVoltage: user.houseVoltage,
      ...(clientOrderId !== undefined ? { clientOrderId } : {}),
    });

    return await ctx.db.get("orders", orderId);
  },
});

/**
 * List orders belonging to the currently signed-in client, newest first.
 */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuthUser(ctx);
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    return orders.sort((a, b) => b.createdAt - a.createdAt);
  },
});

function enrichOrderWithCustomer(
  order: Doc<"orders">,
  customer: Doc<"users"> | null,
) {
  return {
    ...order,
    customer: customer
      ? {
          name: customer.name,
          email: customer.email,
          phone: customer.phone ?? null,
          ci: customer.ci ?? null,
          address: order.deliveryAddress ?? customer.address ?? null,
          houseVoltage: order.houseVoltage ?? customer.houseVoltage ?? null,
        }
      : null,
  };
}

/**
 * Fetch a single order enriched with customer contact details for its invoice/detail view.
 * Accessible only to the order's owner or a store administrator; returns `null`
 * when unauthenticated, not found, or unauthorized (matching `products.getById`).
 */
export const getById = query({
  args: {
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    const viewerId = await getAuthUserId(ctx);
    if (viewerId === null) {
      return null;
    }
    const viewer = await ctx.db.get("users", viewerId);
    if (viewer === null) {
      return null;
    }

    const normalizedId = ctx.db.normalizeId("orders", args.orderId.trim());
    if (normalizedId === null) {
      return null;
    }

    const order = await ctx.db.get("orders", normalizedId);
    if (order === null) {
      return null;
    }

    if (viewer.role !== "admin" && order.userId !== viewer._id) {
      return null;
    }

    const customer = await ctx.db.get("users", order.userId);
    return enrichOrderWithCustomer(order, customer);
  },
});

/**
 * List all orders enriched with customer details for the admin inbox.
 */
export const listAll = query({
  args: {
    status: v.optional(vOrderStatus),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const status = args.status;
    const orders =
      status !== undefined
        ? await ctx.db
            .query("orders")
            .withIndex("by_status_and_created_at", (q) => q.eq("status", status))
            .order("desc")
            .collect()
        : await ctx.db
            .query("orders")
            .withIndex("by_created_at")
            .order("desc")
            .collect();

    const uniqueUserIds = Array.from(new Set(orders.map((order) => order.userId)));
    const userDocs = await Promise.all(
      uniqueUserIds.map((userId) => ctx.db.get("users", userId)),
    );
    const usersById = new Map<Id<"users">, Doc<"users">>();
    for (const user of userDocs) {
      if (user !== null) {
        usersById.set(user._id, user);
      }
    }

    return orders.map((order) =>
      enrichOrderWithCustomer(order, usersById.get(order.userId) ?? null),
    );
  },
});

/**
 * Update an active order's fulfillment status between pendiente and atendido (admin only).
 */
export const updateStatus = mutation({
  args: {
    orderId: v.id("orders"),
    status: vActiveOrderStatus,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const order = await ctx.db.get("orders", args.orderId);
    if (order === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Pedido no encontrado",
      });
    }

    if (order.status === "cancelado") {
      throw new ConvexError({
        code: "ORDER_CANCELLED",
        message:
          "No puedes cambiar el estado de un pedido cancelado porque su stock ya fue devuelto",
      });
    }

    await ctx.db.patch("orders", args.orderId, { status: args.status });
    return await ctx.db.get("orders", args.orderId);
  },
});

/**
 * Cancel an order and return every item's quantity back to product stock (admin only).
 * Idempotent if the order is already canceled (never restores stock twice).
 */
export const cancel = mutation({
  args: {
    orderId: v.id("orders"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const order = await ctx.db.get("orders", args.orderId);
    if (order === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Pedido no encontrado",
      });
    }

    if (order.status === "cancelado") {
      return order;
    }

    await restoreOrderStock(ctx, order.items);
    await ctx.db.patch("orders", args.orderId, {
      status: "cancelado",
      cancelledAt: Date.now(),
    });
    return await ctx.db.get("orders", args.orderId);
  },
});

/**
 * Permanently delete an order, returning item quantities to stock unless the
 * order was already canceled (admin only).
 */
export const remove = mutation({
  args: {
    orderId: v.id("orders"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const order = await ctx.db.get("orders", args.orderId);
    if (order === null) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Pedido no encontrado",
      });
    }

    if (order.status !== "cancelado") {
      await restoreOrderStock(ctx, order.items);
    }

    await ctx.db.delete("orders", args.orderId);
    return null;
  },
});
