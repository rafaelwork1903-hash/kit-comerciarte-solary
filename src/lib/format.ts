import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import type {
  HouseVoltage,
  InverterVoltage,
  OrderStatus,
  ProductType,
  SystemProductType,
} from "@/lib/data";

export const PRODUCT_TYPE_LABELS: Record<SystemProductType, string> = {
  panel: "Paneles",
  inversor: "Inversores",
  bateria: "Baterías",
  controlador: "Controladores",
  accesorio: "Accesorios",
};

export const PRODUCT_TYPE_SINGULAR: Record<SystemProductType, string> = {
  panel: "Panel",
  inversor: "Inversor",
  bateria: "Batería",
  controlador: "Controlador",
  accesorio: "Accesorio",
};

export const PRODUCT_TYPES_ORDER: SystemProductType[] = [
  "panel",
  "inversor",
  "bateria",
  "controlador",
  "accesorio",
];

export function getProductTypeLabel(type: ProductType): string {
  return (PRODUCT_TYPE_LABELS as Record<string, string>)[type] ?? type;
}

export function getProductTypeSingular(type: ProductType): string {
  return (PRODUCT_TYPE_SINGULAR as Record<string, string>)[type] ?? type;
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

function extractErrorPayload(error: unknown): {
  code?: string;
  message?: string;
  rawText: string;
} {
  let code: string | undefined;
  let message: string | undefined;
  let rawText = "";

  if (typeof error === "object" && error !== null) {
    if ("data" in error) {
      const data = (error as { data?: unknown }).data;
      if (typeof data === "string") {
        message = data;
      } else if (typeof data === "object" && data !== null) {
        if (
          "code" in data &&
          typeof (data as { code?: unknown }).code === "string"
        ) {
          code = (data as { code: string }).code;
        }
        if (
          "message" in data &&
          typeof (data as { message?: unknown }).message === "string"
        ) {
          message = (data as { message: string }).message;
        }
      }
    }
    if (
      "message" in error &&
      typeof (error as { message?: unknown }).message === "string"
    ) {
      rawText = (error as { message: string }).message;
    }
  } else if (typeof error === "string") {
    rawText = error;
  }

  return { code, message, rawText };
}

/**
 * Map authentication errors (ConvexError, network, or runtime errors) into clear,
 * user-friendly Spanish messages without technical request IDs or stack traces.
 */
export function formatAuthErrorMessage(error: unknown): string {
  const { code, message, rawText } = extractErrorPayload(error);
  const combined = `${code ?? ""} ${message ?? ""} ${rawText}`.toLowerCase();

  if (
    code === "INVALID_CREDENTIALS" ||
    combined.includes("invalid_credentials") ||
    combined.includes("correo o contraseña incorrectos") ||
    combined.includes("contraseña incorrecta") ||
    combined.includes("invalid credentials") ||
    combined.includes("usuario o contraseña")
  ) {
    return "El correo electrónico o la contraseña son incorrectos. Verifica tus datos e inténtalo de nuevo.";
  }

  if (
    code === "EMAIL_TAKEN" ||
    combined.includes("email_taken") ||
    combined.includes("ya existe una cuenta")
  ) {
    return "Ya existe una cuenta registrada con este correo electrónico. Cambia a «Iniciar sesión» para ingresar.";
  }

  if (
    code === "PASSWORD_TOO_SHORT" ||
    combined.includes("password_too_short") ||
    combined.includes("al menos 6 caracteres")
  ) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }

  if (
    code === "INVALID_EMAIL" ||
    combined.includes("invalid_email") ||
    combined.includes("correo electrónico válido")
  ) {
    return "Ingresa un correo electrónico válido (por ejemplo: nombre@correo.com).";
  }

  if (
    code === "INVALID_NAME" ||
    combined.includes("invalid_name") ||
    combined.includes("nombre debe tener al menos 2")
  ) {
    return "Por favor ingresa tu nombre y apellido (mínimo 2 letras).";
  }

  if (
    combined.includes("could not find public function") ||
    combined.includes("network") ||
    combined.includes("failed to fetch") ||
    combined.includes("offline")
  ) {
    return "No pudimos conectar con el servidor. Verifica tu conexión a internet e inténtalo de nuevo.";
  }

  if (message && message.trim().length > 0) {
    return message.trim();
  }

  const cleaned = rawText
    .replace(/\[convex[^\]]*\]/gi, "")
    .replace(/\[request id:[^\]]*\]/gi, "")
    .replace(/server error/gi, "")
    .replace(/uncaught convexerror:/gi, "")
    .replace(/\s+at\s+.*/s, "")
    .trim();

  if (cleaned.length > 0 && !cleaned.startsWith("{")) {
    return cleaned;
  }

  return "No pudimos iniciar sesión. Verifica tu correo y contraseña e inténtalo nuevamente.";
}

/**
 * Extract a clean Spanish message from any Convex mutation/query error.
 */
export function extractConvexErrorMessage(
  error: unknown,
  fallback = "Ocurrió un error al procesar tu solicitud. Intenta nuevamente.",
): string {
  const { message, rawText } = extractErrorPayload(error);
  if (message && message.trim().length > 0) {
    return message.trim();
  }

  const jsonMatch = rawText.match(/"message"\s*:\s*"([^"]+)"/);
  if (jsonMatch?.[1]) {
    return jsonMatch[1];
  }

  const cleaned = rawText
    .replace(/\[convex[^\]]*\]/gi, "")
    .replace(/\[request id:[^\]]*\]/gi, "")
    .replace(/server error/gi, "")
    .replace(/uncaught convexerror:/gi, "")
    .replace(/\s+at\s+.*/s, "")
    .trim();

  return cleaned.length > 0 ? cleaned : fallback;
}
