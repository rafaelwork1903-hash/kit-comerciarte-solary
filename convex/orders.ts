import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireAuthUser } from "./lib/auth";
import { calculateOrderTotals } from "./lib/pricing";
import { vOrderStatus } from "./schema";

/**
 * Create a new order for the authenticated client with server-validated prices,
 * stock verification/decrement, and montaje calculation.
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
    clientOrderId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    if (!user.profileCompleted) {
      throw new ConvexError({
        code: "PROFILE_INCOMPLETE",
        message: "Completa tus datos de contacto antes de confirmar el pedido",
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
        message: "El kit debe incluir al menos un producto",
      });
    }

    // Aggregate duplicate productId entries so stock validation cannot be bypassed.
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
      });
      stockUpdates.push({
        productId: product._id,
        nextStock: product.stock - qty,
      });
    }

    const montajeDoc = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "montaje"))
      .unique();

    const { subtotal, montajeCost, total } = calculateOrderTotals({
      items: resolvedItems,
      montaje: args.montaje,
      montajeSetting: montajeDoc
        ? { mode: montajeDoc.mode, value: montajeDoc.value }
        : null,
    });

    for (const update of stockUpdates) {
      await ctx.db.patch("products", update.productId, {
        stock: update.nextStock,
      });
    }

    const orderId = await ctx.db.insert("orders", {
      userId: user._id,
      items: resolvedItems,
      montaje: args.montaje,
      montajeCost,
      subtotal,
      total,
      status: "pendiente",
      createdAt: Date.now(),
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

    return orders.map((order) => {
      const customer = usersById.get(order.userId);
      return {
        ...order,
        customer: customer
          ? {
              name: customer.name,
              email: customer.email,
              phone: customer.phone ?? null,
              ci: customer.ci ?? null,
            }
          : null,
      };
    });
  },
});

/**
 * Update an order's fulfillment status (admin only).
 */
export const updateStatus = mutation({
  args: {
    orderId: v.id("orders"),
    status: vOrderStatus,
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

    await ctx.db.patch("orders", args.orderId, { status: args.status });
    return await ctx.db.get("orders", args.orderId);
  },
});
