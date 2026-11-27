import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  roundCurrency,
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
  if (!Number.isFinite(percentage) || percentage <= 0) {
    return "0%";
  }
  return `${roundCurrency(percentage)}%`;
}

/**
 * Append a parenthesized percentage suffix when it rounds above 0% (e.g. `"Ahorro Kit Solar (10%)"`).
 */
export function formatLabelWithPercentage(
  label: string,
  percentage: number,
): string {
  if (!Number.isFinite(percentage)) {
    return label;
  }
  const rounded = roundCurrency(percentage);
  if (rounded <= 0) {
    return label;
  }
  return `${label} (${rounded}%)`;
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

/**
 * Format the inverter wattage range and panel count range of a kit accessory rule.
 */
export function formatAccessoryRuleCriteria(rule: {
  minInverterWattage?: number;
  maxInverterWattage?: number;
  minPanels?: number;
  maxPanels?: number;
}): {
  inverterLabel: string;
  panelsLabel: string;
  summaryLabel: string;
} {
  let inverterLabel = "Cualquier inversor";
  if (
    rule.minInverterWattage !== undefined &&
    rule.maxInverterWattage !== undefined
  ) {
    inverterLabel =
      rule.minInverterWattage === rule.maxInverterWattage
        ? `Inversor ${formatWattage(rule.minInverterWattage)}`
        : `Inversor ${formatWattage(rule.minInverterWattage)} – ${formatWattage(rule.maxInverterWattage)}`;
  } else if (rule.minInverterWattage !== undefined) {
    inverterLabel = `Inversor desde ${formatWattage(rule.minInverterWattage)}`;
  } else if (rule.maxInverterWattage !== undefined) {
    inverterLabel = `Inversor hasta ${formatWattage(rule.maxInverterWattage)}`;
  }

  let panelsLabel = "Cualquier cantidad de paneles";
  if (rule.minPanels !== undefined && rule.maxPanels !== undefined) {
    panelsLabel =
      rule.minPanels === rule.maxPanels
        ? `${rule.minPanels} ${rule.minPanels === 1 ? "panel" : "paneles"}`
        : `${rule.minPanels} a ${rule.maxPanels} paneles`;
  } else if (rule.minPanels !== undefined) {
    panelsLabel = `${rule.minPanels} o más paneles`;
  } else if (rule.maxPanels !== undefined) {
    panelsLabel = `Hasta ${rule.maxPanels} ${rule.maxPanels === 1 ? "panel" : "paneles"}`;
  }

  return {
    inverterLabel,
    panelsLabel,
    summaryLabel: `${inverterLabel} · ${panelsLabel}`,
  };
}
