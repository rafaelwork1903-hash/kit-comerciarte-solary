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
  KitAccessoryRuleItem,
  KitAccessoryRuleSpec,
  OrderStatus,
  OrderTotals,
  PricedKitItem,
  ProductType,
  SystemProductType,
  VoltageConflict,
} from "../../../convex/lib/pricing";
export {
  areKitAccessoriesSatisfied,
  buildVoltageConflictMessage,
  calculateDiscountPercentage,
  calculateGarantiaCost,
  calculateInverterWattage,
  calculateKitExtrasPreview,
  calculateKitItemsNetCost,
  calculateMontajeCost,
  calculateOrderTotals,
  countPanels,
  doesAccessoryRuleMatchKit,
  filterActiveAccessoryRules,
  findVoltageConflicts,
  GARANTIA_RATE,
  hasComplementaryKitItems,
  isCoreKitProductType,
  isCurrentMontajeRateOrder,
  isKitComposition,
  isSystemProductType,
  KIT_REQUIRED_TYPES,
  MONTAJE_RATE,
  requires220,
  resolveDiscountPercentage,
  resolveMatchingKitAccessories,
  resolveWholesaleUnitPrice,
  roundCurrency,
  SYSTEM_CATEGORIES,
  SYSTEM_PRODUCT_TYPES,
} from "../../../convex/lib/pricing";

export type ProductId = Id<"products">;
export type OrderId = Id<"orders">;
export type UserId = Id<"users">;
export type KitAccessoryRuleId = Id<"kitAccessoryRules">;

export type Product = Doc<"products">;
export type Order = Doc<"orders">;
export type UserProfile = Doc<"users">;
export type KitAccessoryRule = Doc<"kitAccessoryRules">;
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

export type CreateKitAccessoryRuleInput = {
  name: string;
  description?: string;
  minInverterWattage?: number;
  maxInverterWattage?: number;
  minPanels?: number;
  maxPanels?: number;
  items: Array<{ productId: ProductId; qty: number }>;
  active?: boolean;
};

export type UpdateKitAccessoryRuleInput = {
  ruleId: KitAccessoryRuleId;
  name?: string;
  description?: string | null;
  minInverterWattage?: number | null;
  maxInverterWattage?: number | null;
  minPanels?: number | null;
  maxPanels?: number | null;
  items?: Array<{ productId: ProductId; qty: number }>;
  active?: boolean;
};
