export type ProductType =
  | "panel"
  | "inversor"
  | "bateria"
  | "controlador"
  | "accesorio";

export type MontajeMode = "fijo" | "porcentaje";

export type OrderStatus = "pendiente" | "atendido";

export type MontajeSetting = {
  mode: MontajeMode;
  value: number;
};

export type PricedKitItem = {
  qty: number;
  unitPrice: number;
  wattage?: number;
};

export type OrderTotals = {
  subtotal: number;
  montajeCost: number;
  total: number;
  totalWattage: number;
};

/**
 * Round monetary values to 2 decimal places without floating-point drift.
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Compute montaje cost from subtotal and the active montaje setting.
 */
export function calculateMontajeCost(
  subtotal: number,
  montaje: boolean,
  setting: MontajeSetting | null,
): number {
  if (!montaje || setting === null || subtotal <= 0) {
    return 0;
  }

  const normalizedValue = Math.max(0, setting.value);
  if (setting.mode === "fijo") {
    return roundCurrency(normalizedValue);
  }

  return roundCurrency(subtotal * (normalizedValue / 100));
}

/**
 * Compute kit subtotal, montaje cost, total price, and total wattage.
 */
export function calculateOrderTotals(params: {
  items: PricedKitItem[];
  montaje: boolean;
  montajeSetting: MontajeSetting | null;
}): OrderTotals {
  const subtotal = roundCurrency(
    params.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
  );
  const montajeCost = calculateMontajeCost(
    subtotal,
    params.montaje,
    params.montajeSetting,
  );
  const total = roundCurrency(subtotal + montajeCost);
  const totalWattage = params.items.reduce(
    (sum, item) => sum + item.qty * (item.wattage ?? 0),
    0,
  );

  return {
    subtotal,
    montajeCost,
    total,
    totalWattage,
  };
}
