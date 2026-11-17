import type { Doc, Id } from "../../../convex/_generated/dataModel";
import type { MontajeMode, OrderStatus } from "../../../convex/lib/pricing";

export type {
  MontajeMode,
  MontajeSetting,
  OrderStatus,
  OrderTotals,
  PricedKitItem,
  ProductType,
} from "../../../convex/lib/pricing";
export {
  calculateMontajeCost,
  calculateOrderTotals,
  roundCurrency,
} from "../../../convex/lib/pricing";

export type ProductId = Id<"products">;
export type OrderId = Id<"orders">;
export type UserId = Id<"users">;

export type Product = Doc<"products">;
export type Order = Doc<"orders">;
export type UserProfile = Doc<"users">;
export type UserRole = UserProfile["role"];

export type MontajeConfig = {
  key: string;
  mode: MontajeMode;
  value: number;
};

export type OrderCustomerSummary = {
  name: string;
  email: string;
  phone: string | null;
  ci: string | null;
};

export type AdminOrder = Order & {
  customer: OrderCustomerSummary | null;
};

export type OrderItemInput = {
  productId: ProductId;
  qty: number;
};

export type CreateOrderInput = {
  items: OrderItemInput[];
  montaje: boolean;
  clientOrderId?: string;
};

export type CreateProductInput = {
  name: string;
  brand: string;
  type: Product["type"];
  wattage: number;
  price: number;
  stock: number;
  description: string;
  photos: string[];
  active?: boolean;
};

export type UpdateProductInput = {
  productId: ProductId;
  name?: string;
  brand?: string;
  type?: Product["type"];
  wattage?: number;
  price?: number;
  stock?: number;
  description?: string;
  photos?: string[];
  active?: boolean;
};

export type CompleteProfileInput = {
  name: string;
  phone: string;
  ci: string;
};

export type UpdateOrderStatusInput = {
  orderId: OrderId;
  status: OrderStatus;
};
