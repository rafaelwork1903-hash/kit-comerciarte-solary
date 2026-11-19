/**
 * Centralized error mapping, network-failure detection, and order idempotency key helpers.
 */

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

function stripConvexNoise(rawText: string): string {
  return rawText
    .replace(/\[convex[^\]]*\]/gi, "")
    .replace(/\[request id:[^\]]*\]/gi, "")
    .replace(/server error/gi, "")
    .replace(/uncaught convexerror:/gi, "")
    .replace(/\s+at\s+.*/s, "")
    .trim();
}

/**
 * Detect likely network/offline errors so orders can safely queue in IndexedDB.
 */
export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("network") ||
      msg.includes("failed to fetch") ||
      msg.includes("offline") ||
      msg.includes("timeout")
    );
  }
  return false;
}

/**
 * Generate a unique idempotency key for client-submitted / offline-queued orders.
 */
export function createClientOrderId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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

  const cleaned = stripConvexNoise(rawText);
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

  const cleaned = stripConvexNoise(rawText);
  return cleaned.length > 0 ? cleaned : fallback;
}
