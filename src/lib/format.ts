import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import type { OrderStatus, ProductType } from "@/lib/data";

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  panel: "Paneles",
  inversor: "Inversores",
  bateria: "Baterías",
  controlador: "Controladores",
  accesorio: "Accesorios",
};

export const PRODUCT_TYPE_SINGULAR: Record<ProductType, string> = {
  panel: "Panel",
  inversor: "Inversor",
  bateria: "Batería",
  controlador: "Controlador",
  accesorio: "Accesorio",
};

export const PRODUCT_TYPES_ORDER: ProductType[] = [
  "panel",
  "inversor",
  "bateria",
  "controlador",
  "accesorio",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  atendido: "Atendido",
};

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
