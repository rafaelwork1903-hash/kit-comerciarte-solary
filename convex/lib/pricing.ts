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

/** Warranty surcharge applied on top of the kit amount when montaje is chosen. */
export const GARANTIA_RATE = 0.05;

export type ActiveOrderStatus = "pendiente" | "atendido";
export type OrderStatus = ActiveOrderStatus | "cancelado";

/** Inverter voltage spec: "dual" means it works on both 110 V and 220 V. */
export type InverterVoltage = "110" | "220" | "dual";
export type HouseVoltage = "110" | "220";

export type MontajeTier = {
  /** Applies when the kit has up to this many panels (inclusive). */
  maxPanels: number;
  price: number;
};

export type KitPricing = {
  montajeTiers: MontajeTier[];
  /** Flat montaje price when the panel count exceeds the last tier. */
  montajeOverflowPrice: number;
};

export const DEFAULT_KIT_PRICING: KitPricing = {
  montajeTiers: [{ maxPanels: 8, price: 200 }],
  montajeOverflowPrice: 350,
};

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

export function sortMontajeTiers(tiers: MontajeTier[]): MontajeTier[] {
  return [...tiers].sort((a, b) => a.maxPanels - b.maxPanels);
}

/**
 * Montaje is offered only once the store configured at least one non-zero price.
 */
export function isMontajeConfigured(pricing: KitPricing | null): boolean {
  if (pricing === null) return false;
  return (
    pricing.montajeOverflowPrice > 0 ||
    pricing.montajeTiers.some((tier) => tier.price > 0)
  );
}

/**
 * Montaje price for a given panel count: the first tier whose `maxPanels`
 * covers the count, otherwise the overflow price.
 */
export function calculateMontajeCost(
  panelCount: number,
  pricing: KitPricing | null,
): number {
  if (pricing === null || panelCount <= 0) return 0;
  const tier = sortMontajeTiers(pricing.montajeTiers).find(
    (candidate) => panelCount <= candidate.maxPanels,
  );
  const price = tier ? tier.price : pricing.montajeOverflowPrice;
  return roundCurrency(Math.max(0, price));
}

/**
 * Full order breakdown. When the items form a solar kit (`panel` + `inversor` +
 * `bateria`), each item is priced at its wholesale unit price instead of retail,
 * yielding an automatic net savings (`discount`) and percentage (`discountPercentage`)
 * compared against the retail `subtotal`.
 * total = (subtotal − discount) + montaje + warranty, where
 * warranty = 5% × (subtotal − discount + montaje).
 */
export function calculateOrderTotals(params: {
  items: PricedKitItem[];
  montaje: boolean;
  garantia?: boolean;
  pricing: KitPricing | null;
}): OrderTotals {
  const { items, pricing } = params;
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

  const netEquipmentSubtotal = roundCurrency(subtotal - discount);
  const montajeApplied =
    params.montaje && isKit && isMontajeConfigured(pricing);
  const montajeCost = montajeApplied
    ? calculateMontajeCost(panelCount, pricing)
    : 0;
  const garantiaApplied = montajeApplied && params.garantia === true;
  const garantiaCost = garantiaApplied
    ? roundCurrency((netEquipmentSubtotal + montajeCost) * GARANTIA_RATE)
    : 0;
  const total = roundCurrency(netEquipmentSubtotal + montajeCost + garantiaCost);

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

/**
 * Validate an admin pricing configuration. Returns a Spanish error message or null.
 */
export function validateKitPricing(pricing: KitPricing): string | null {
  const sorted = sortMontajeTiers(pricing.montajeTiers);
  for (let index = 0; index < sorted.length; index += 1) {
    const tier = sorted[index];
    if (!Number.isInteger(tier.maxPanels) || tier.maxPanels < 1) {
      return "Cada rango de montaje debe indicar una cantidad de paneles entera mayor a 0.";
    }
    if (index > 0 && tier.maxPanels === sorted[index - 1].maxPanels) {
      return `Hay dos rangos de montaje para ${tier.maxPanels} paneles. Deja solo uno.`;
    }
    if (!Number.isFinite(tier.price) || tier.price < 0) {
      return "El precio de cada rango de montaje debe ser mayor o igual a 0.";
    }
  }
  if (
    !Number.isFinite(pricing.montajeOverflowPrice) ||
    pricing.montajeOverflowPrice < 0
  ) {
    return "El precio de montaje para kits grandes debe ser mayor o igual a 0.";
  }
  return null;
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
