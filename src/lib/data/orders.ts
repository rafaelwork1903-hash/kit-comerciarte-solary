import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { convexClient } from "../convexClient";
import type {
  AdminOrder,
  CreateOrderInput,
  Order,
  OrderStatus,
  UpdateOrderStatusInput,
} from "./types";

/**
 * Submit an order directly through the Convex client (used by offline queue sync).
 */
export async function createOrder(
  input: CreateOrderInput,
): Promise<Order | null> {
  return await convexClient.mutation(api.orders.create, input);
}

/**
 * Hook returning a mutation wrapper to submit a new order.
 */
export function useCreateOrder(): (
  input: CreateOrderInput,
) => Promise<Order | null> {
  const create = useMutation(api.orders.create);
  return (input) => create(input);
}

/**
 * Subscribe to the authenticated client's orders, newest first.
 */
export function useMyOrders(enabled = true): {
  orders: Order[] | undefined;
  isLoading: boolean;
} {
  const orders = useQuery(api.orders.listMine, enabled ? {} : "skip");
  return {
    orders: enabled ? orders : undefined,
    isLoading: enabled && orders === undefined,
  };
}

/**
 * Subscribe to all store orders enriched with customer contact details (admin only).
 */
export function useAllOrders(
  status?: OrderStatus,
  enabled = true,
): {
  orders: AdminOrder[] | undefined;
  isLoading: boolean;
} {
  const orders = useQuery(
    api.orders.listAll,
    enabled ? (status ? { status } : {}) : "skip",
  );
  return {
    orders: enabled ? orders : undefined,
    isLoading: enabled && orders === undefined,
  };
}

/**
 * Update an order's fulfillment status (admin only).
 */
export function useUpdateOrderStatus(): (
  input: UpdateOrderStatusInput,
) => Promise<Order | null> {
  const updateStatus = useMutation(api.orders.updateStatus);
  return (input) => updateStatus(input);
}
