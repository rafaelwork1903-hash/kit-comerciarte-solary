import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  SYSTEM_CATEGORIES,
  type HouseVoltage,
  type InverterVoltage,
  type OrderStatus,
  type ProductType,
} from "@/lib/data";

const SYSTEM_LABEL_BY_KEY = new Map<string, string>(
  SYSTEM_CATEGORIES.map((category) => [category.key, category.label]),
);

const SYSTEM_SINGULAR_BY_KEY = new Map<string, string>(
  SYSTEM_CATEGORIES.map((category) => [category.key, category.singular]),
);

export function getProductTypeLabel(type: ProductType): string {
  return SYSTEM_LABEL_BY_KEY.get(type) ?? type;
}

export function getProductTypeSingular(type: ProductType): string {
  return SYSTEM_SINGULAR_BY_KEY.get(type) ?? type;
}

export const INVERTER_VOLTAGE_LABELS: Record<InverterVoltage, string> = {
  "110": "110 V",
  "220": "220 V",
  dual: "110 V / 220 V",
};

export const HOUSE_VOLTAGE_LABELS: Record<HouseVoltage, string> = {
  "110": "Solo 110 V (Monofásico)",
  "220": "Posee 220 V (110 V / 220 V)",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  atendido: "Atendido",
  cancelado: "Cancelado",
};

/**
 * Format an inverter's charging (input) and household supply (output) voltage spec.
 */
export function formatInverterVoltage(
  inputVoltage?: InverterVoltage,
  outputVoltage?: InverterVoltage,
): string | null {
  if (!inputVoltage && !outputVoltage) return null;
  if (inputVoltage && inputVoltage === outputVoltage) {
    return INVERTER_VOLTAGE_LABELS[inputVoltage];
  }
  const inputLabel = inputVoltage ? INVERTER_VOLTAGE_LABELS[inputVoltage] : "—";
  const outputLabel = outputVoltage
    ? INVERTER_VOLTAGE_LABELS[outputVoltage]
    : "—";
  return `Carga ${inputLabel} · Salida ${outputLabel}`;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

/**
 * Format a percentage value cleanly without trailing `.00` noise (e.g. `10%`, `12.5%`).
 */
export function formatPercentage(percentage: number): string {
  const rounded = Math.round((percentage + Number.EPSILON) * 100) / 100;
  return `${Number(rounded.toFixed(2))}%`;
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
  if (
    params.discountPercentage !== undefined &&
    Number.isFinite(params.discountPercentage) &&
    params.discountPercentage > 0
  ) {
    return params.discountPercentage;
  }
  const discount = params.discount ?? 0;
  if (params.subtotal <= 0 || discount <= 0) {
    return 0;
  }
  return Math.round(((discount / params.subtotal) + Number.EPSILON) * 10000) / 100;
}

export function formatInteger(value: number): string {
  return numberFormatter.format(value);
}

export function formatWattage(watts: number): string {
  if (watts <= 0) {
    return "0 W";
  }
  if (watts >= 1000) {
    const kw = watts / 1000;
    const kwFormatted = Number.isInteger(kw) ? String(kw) : kw.toFixed(2);
    return `${formatInteger(watts)} W (${kwFormatted} kW)`;
  }
  return `${formatInteger(watts)} W`;
}

export function formatCompactWattage(watts: number): string {
  if (watts <= 0) {
    return "0 W";
  }
  return `${formatInteger(watts)} W`;
}

export function formatOrderTimestamp(timestamp: number): string {
  return format(new Date(timestamp), "d MMM yyyy, HH:mm", { locale: es });
}

export function formatOrderRelativeTime(timestamp: number): string {
  return formatDistanceToNow(new Date(timestamp), {
    addSuffix: true,
    locale: es,
  });
}
