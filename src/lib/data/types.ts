import type { Doc, Id } from "../../../convex/_generated/dataModel";
import type {
  ActiveOrderStatus,
  HouseVoltage,
  InverterVoltage,
} from "../../../convex/lib/pricing";

export type {
  ActiveOrderStatus,
  CategoryDefinition,
  HouseVoltage,
  InverterVoltage,
  OrderStatus,
  OrderTotals,
  PricedKitItem,
  ProductType,
  SystemProductType,
  VoltageConflict,
} from "../../../convex/lib/pricing";
export {
  buildVoltageConflictMessage,
  calculateDiscountPercentage,
  calculateGarantiaCost,
  calculateKitExtrasPreview,
  calculateMontajeCost,
  calculateOrderTotals,
  countPanels,
  findVoltageConflicts,
  GARANTIA_RATE,
  isCurrentMontajeRateOrder,
  isKitComposition,
  isSystemProductType,
  KIT_REQUIRED_TYPES,
  MONTAJE_RATE,
  requires220,
  resolveDiscountPercentage,
  resolveWholesaleUnitPrice,
  roundCurrency,
  SYSTEM_CATEGORIES,
  SYSTEM_PRODUCT_TYPES,
} from "../../../convex/lib/pricing";

export type ProductId = Id<"products">;
export type OrderId = Id<"orders">;
export type UserId = Id<"users">;

export type Product = Doc<"products">;
export type Order = Doc<"orders">;
export type UserProfile = Doc<"users">;
export type UserRole = UserProfile["role"];

export type OrderCustomerSummary = {
  name: string;
  email: string;
  phone: string | null;
  ci: string | null;
  address: string | null;
  houseVoltage: HouseVoltage | null;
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
  garantia?: boolean;
  clientOrderId?: string;
};

export type CreateProductInput = {
  name: string;
  brand: string;
  type: Product["type"];
  wattage: number;
  price: number;
  wholesalePrice?: number;
  stock: number;
  description: string;
  photos: string[];
  active?: boolean;
  inputVoltage?: InverterVoltage;
  outputVoltage?: InverterVoltage;
};

export type UpdateProductInput = {
  productId: ProductId;
  name?: string;
  brand?: string;
  type?: Product["type"];
  wattage?: number;
  price?: number;
  wholesalePrice?: number;
  stock?: number;
  description?: string;
  photos?: string[];
  active?: boolean;
  inputVoltage?: InverterVoltage;
  outputVoltage?: InverterVoltage;
};

export type CompleteProfileInput = {
  name: string;
  phone: string;
  ci: string;
  address: string;
  houseVoltage: HouseVoltage;
};

export type UpdateOrderStatusInput = {
  orderId: OrderId;
  status: ActiveOrderStatus;
};
