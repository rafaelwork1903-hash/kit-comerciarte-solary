/**
 * Pure pricing, kit-detection and electrical-compatibility rules shared by the
 * Convex backend (authoritative) and the offline-first client (preview).
 * Keep this module free of Convex runtime imports so both sides can use it.
 */

/** Built-in categories. Admin-created categories use their label as key. */
export const SYSTEM_PRODUCT_TYPES = [
  "panel",
  "inversor",
  "bateria",
  "controlador",
  "accesorio",
] as const;

export type SystemProductType = (typeof SYSTEM_PRODUCT_TYPES)[number];

/** Product category key: a system type or the label of an admin category. */
export type ProductType = string;

export type CategoryDefinition = {
  key: ProductType;
  label: string;
  singular: string;
  hasWattage: boolean;
  system: boolean;
};

export const SYSTEM_CATEGORIES: CategoryDefinition[] = [
  { key: "panel", label: "Paneles", singular: "Panel", hasWattage: true, system: true },
  { key: "inversor", label: "Inversores", singular: "Inversor", hasWattage: true, system: true },
  { key: "bateria", label: "Baterías", singular: "Batería", hasWattage: true, system: true },
  { key: "controlador", label: "Controladores", singular: "Controlador", hasWattage: true, system: true },
  { key: "accesorio", label: "Accesorios", singular: "Accesorio", hasWattage: false, system: true },
];

export function isSystemProductType(value: string): value is SystemProductType {
  return (SYSTEM_PRODUCT_TYPES as readonly string[]).includes(value);
}

/** A purchase containing all of these categories is treated as a solar kit. */
export const KIT_REQUIRED_TYPES = ["panel", "inversor", "bateria"] as const;

/** Installation/montaje surcharge applied on the net kit equipment total (7%). */
export const MONTAJE_RATE = 0.07;

/** Warranty surcharge applied on top of the kit amount when montaje is chosen (5%). */
export const GARANTIA_RATE = 0.05;

export type ActiveOrderStatus = "pendiente" | "atendido";
export type OrderStatus = ActiveOrderStatus | "cancelado";

/** Inverter voltage spec: "dual" means it works on both 110 V and 220 V. */
export type InverterVoltage = "110" | "220" | "dual";
export type HouseVoltage = "110" | "220";

export type PricedKitItem = {
  qty: number;
  unitPrice: number;
  wholesalePrice?: number;
  wattage?: number;
  type?: ProductType;
};

export type OrderTotals = {
  subtotal: number;
  discount: number;
  discountPercentage: number;
  montajeCost: number;
  garantiaCost: number;
  total: number;
  isKit: boolean;
  panelCount: number;
  montajeApplied: boolean;
  garantiaApplied: boolean;
};

/**
 * Round monetary values to 2 decimal places without floating-point drift.
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Resolve the effective wholesale unit price for an item inside a solar kit.
 * Falls back to retail `unitPrice` for legacy products without `wholesalePrice`,
 * and never exceeds the retail unit price.
 */
export function resolveWholesaleUnitPrice(item: {
  unitPrice: number;
  wholesalePrice?: number;
}): number {
  if (
    item.wholesalePrice === undefined ||
    !Number.isFinite(item.wholesalePrice) ||
    item.wholesalePrice < 0
  ) {
    return item.unitPrice;
  }
  return Math.min(item.unitPrice, item.wholesalePrice);
}

/**
 * Compute savings percentage relative to retail subtotal, rounded to 2 decimals.
 */
export function calculateDiscountPercentage(
  subtotal: number,
  discount: number,
): number {
  if (
    !Number.isFinite(subtotal) ||
    !Number.isFinite(discount) ||
    subtotal <= 0 ||
    discount <= 0
  ) {
    return 0;
  }
  return roundCurrency((discount / subtotal) * 100);
}

/**
 * Resolve the kit savings percentage from an order or summary record,
 * computing it from `discount / subtotal` when `discountPercentage` was not stored.
 */
export function resolveDiscountPercentage(params: {
  subtotal: number;
  discount?: number;
  discountPercentage?: number;
}): number {
  const discount = params.discount ?? 0;
  if (!Number.isFinite(discount) || discount <= 0) {
    return 0;
  }
  if (
    params.discountPercentage !== undefined &&
    Number.isFinite(params.discountPercentage) &&
    params.discountPercentage > 0
  ) {
    return roundCurrency(params.discountPercentage);
  }
  return calculateDiscountPercentage(params.subtotal, discount);
}

/**
 * True when the items include at least one panel, one inverter and one battery.
 */
export function isKitComposition(
  items: Array<{ type?: ProductType; qty: number }>,
): boolean {
  return KIT_REQUIRED_TYPES.every((required) =>
    items.some((item) => item.type === required && item.qty > 0),
  );
}

/**
 * Total number of solar panels across the items.
 */
export function countPanels(
  items: Array<{ type?: ProductType; qty: number }>,
): number {
  return items.reduce(
    (sum, item) => (item.type === "panel" ? sum + item.qty : sum),
    0,
  );
}

/**
 * Montaje installation fee for a solar kit: 7% of the net kit equipment total
 * (at wholesale prices).
 */
export function calculateMontajeCost(netEquipmentSubtotal: number): number {
  if (!Number.isFinite(netEquipmentSubtotal) || netEquipmentSubtotal <= 0) {
    return 0;
  }
  return roundCurrency(netEquipmentSubtotal * MONTAJE_RATE);
}

/**
 * Extended warranty fee for a solar kit with installation: 5% of the kit + montaje amount.
 */
export function calculateGarantiaCost(kitWithMontajeTotal: number): number {
  if (!Number.isFinite(kitWithMontajeTotal) || kitWithMontajeTotal <= 0) {
    return 0;
  }
  return roundCurrency(kitWithMontajeTotal * GARANTIA_RATE);
}

/**
 * Preview montaje (7%) and warranty (5%) fees for a solar kit from its retail
 * subtotal and wholesale discount. Single source of truth shared by
 * `calculateOrderTotals` and UI preview controls.
 */
export function calculateKitExtrasPreview(
  subtotal: number,
  discount: number,
): {
  netEquipmentSubtotal: number;
  montajeCost: number;
  garantiaCost: number;
} {
  const netEquipmentSubtotal = roundCurrency(Math.max(0, subtotal - discount));
  const montajeCost = calculateMontajeCost(netEquipmentSubtotal);
  const garantiaCost = calculateGarantiaCost(netEquipmentSubtotal + montajeCost);
  return {
    netEquipmentSubtotal,
    montajeCost,
    garantiaCost,
  };
}

/**
 * True when an order's stored `montajeCost` matches the automatic 7% rate on
 * its net equipment amount (`subtotal - discount`). Distinguishes current 7%
 * orders from historical orders created under legacy flat or panel-tier fees.
 */
export function isCurrentMontajeRateOrder(order: {
  subtotal: number;
  discount?: number;
  montaje: boolean;
  montajeCost: number;
}): boolean {
  if (!order.montaje || !Number.isFinite(order.montajeCost)) {
    return false;
  }
  const netEquipmentSubtotal = roundCurrency(
    Math.max(0, order.subtotal - (order.discount ?? 0)),
  );
  const expected = calculateMontajeCost(netEquipmentSubtotal);
  return expected > 0 && Math.abs(order.montajeCost - expected) <= 0.01;
}

/**
 * Full order breakdown. When the items form a solar kit (`panel` + `inversor` +
 * `bateria`), each item is priced at its wholesale unit price instead of retail,
 * yielding an automatic net savings (`discount`) and percentage (`discountPercentage`)
 * compared against the retail `subtotal`.
 * Montaje adds 7% of the net wholesale kit total (`subtotal − discount`), and
 * warranty adds 5% on top of `(subtotal − discount + montaje)` when montaje is included.
 */
export function calculateOrderTotals(params: {
  items: PricedKitItem[];
  montaje: boolean;
  garantia?: boolean;
}): OrderTotals {
  const { items } = params;
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
  );
  const isKit = isKitComposition(items);
  const panelCount = countPanels(items);

  const kitEquipmentSubtotal = isKit
    ? roundCurrency(
        items.reduce(
          (sum, item) => sum + item.qty * resolveWholesaleUnitPrice(item),
          0,
        ),
      )
    : subtotal;
  const discount = isKit
    ? roundCurrency(Math.max(0, subtotal - kitEquipmentSubtotal))
    : 0;
  const discountPercentage = isKit
    ? calculateDiscountPercentage(subtotal, discount)
    : 0;

  const extrasPreview = calculateKitExtrasPreview(subtotal, discount);
  const montajeApplied = params.montaje && isKit;
  const montajeCost = montajeApplied ? extrasPreview.montajeCost : 0;
  const garantiaApplied = montajeApplied && params.garantia === true;
  const garantiaCost = garantiaApplied ? extrasPreview.garantiaCost : 0;
  const total = roundCurrency(
    extrasPreview.netEquipmentSubtotal + montajeCost + garantiaCost,
  );

  return {
    subtotal,
    discount,
    discountPercentage,
    montajeCost,
    garantiaCost,
    total,
    isKit,
    panelCount,
    montajeApplied,
    garantiaApplied,
  };
}

export type VoltageConflict = {
  name: string;
  needs220Input: boolean;
  needs220Output: boolean;
};

/** True when this inverter spec cannot run on a 110 V-only home. */
export function requires220(voltage: InverterVoltage | undefined): boolean {
  return voltage === "220";
}

/**
 * Inverters that need 220 V (to charge batteries and/or to power the home)
 * when the household only has 110 V. Empty when everything is compatible.
 */
export function findVoltageConflicts(
  items: Array<{
    name: string;
    type?: ProductType;
    inputVoltage?: InverterVoltage;
    outputVoltage?: InverterVoltage;
  }>,
  houseVoltage: HouseVoltage | undefined,
): VoltageConflict[] {
  if (houseVoltage !== "110") return [];

  const conflicts: VoltageConflict[] = [];
  for (const item of items) {
    if (item.type !== "inversor") continue;
    const needs220Input = requires220(item.inputVoltage);
    const needs220Output = requires220(item.outputVoltage);
    if (needs220Input || needs220Output) {
      conflicts.push({
        name: item.name,
        needs220Input,
        needs220Output,
      });
    }
  }
  return conflicts;
}

function describeVoltageReason(conflict: VoltageConflict): string {
  if (conflict.needs220Input && conflict.needs220Output) {
    return "funciona únicamente en 220 V tanto para cargar las baterías como para suministrar corriente a la vivienda";
  }
  if (conflict.needs220Input) {
    return "requiere una entrada de 220 V para cargar las baterías desde la red eléctrica";
  }
  return "suministra corriente únicamente en 220 V hacia la vivienda";
}

/**
 * Human explanation shown to the client when a 220 V inverter is blocked.
 */
export function buildVoltageConflictMessage(
  conflicts: VoltageConflict[],
): string {
  if (conflicts.length === 0) return "";

  if (conflicts.length === 1) {
    const [single] = conflicts;
    return `El inversor ${single.name} ${describeVoltageReason(single)}, y en tus datos indicaste que tu vivienda solo tiene 110 V. Elige un inversor compatible con 110 V o actualiza el voltaje en tu perfil si tu casa sí posee fase 220 V.`;
  }

  const details = conflicts
    .map((conflict) => `${conflict.name} (${describeVoltageReason(conflict)})`)
    .join("; ");
  return `Los siguientes inversores requieren fase de 220 V y tu vivienda solo tiene 110 V: ${details}. Cámbialos por modelos compatibles con 110 V o actualiza el voltaje en tu perfil si tu casa sí posee fase 220 V.`;
}
