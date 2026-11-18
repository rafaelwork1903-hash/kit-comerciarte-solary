import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { useGoogleAuth } from "@/lib/data";

function getOAuthErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case "ACCESS_DENIED":
      return "Cancelaste el acceso con Google. Puedes intentarlo nuevamente cuando quieras.";
    case "EXPIRED":
      return "La solicitud de acceso expiró. Intenta continuar con Google otra vez.";
    case "INVALID_FLOW":
      return "La sesión de acceso ya se procesó o cambió de pestaña. Intenta nuevamente.";
    default:
      return "No pudimos completar el inicio de sesión con Google. Intenta de nuevo.";
  }
}

export function GoogleSignInButton({
  label = "Continuar con Google",
  fullWidth = false,
  variant = "primary",
}: {
  label?: string;
  fullWidth?: boolean;
  variant?: "primary" | "secondary";
}) {
  const { signInWithGoogle, flowError } = useGoogleAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleSignIn() {
    setLocalError(null);
    setIsRedirecting(true);
    try {
      const result = await signInWithGoogle();
      if (result.status === "error") {
        setLocalError(getOAuthErrorMessage(result.userError.error));
        setIsRedirecting(false);
      }
    } catch {
      setLocalError(
        "No se pudo conectar con Google. Verifica tu conexión e intenta de nuevo.",
      );
      setIsRedirecting(false);
    }
  }

  const displayError =
    localError ?? (flowError ? getOAuthErrorMessage(flowError.error) : null);

  return (
    <div className={fullWidth ? "w-full space-y-2" : "space-y-2"}>
      <Button
        variant={variant}
        fullWidth={fullWidth}
        isLoading={isRedirecting}
        onClick={handleSignIn}
      >
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-1 2.3-2 3v2.5h3.3c1.9-1.8 3-4.4 3-7.4z"
          />
          <path
            fill="currentColor"
            d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.6C4.6 19.8 8 22 12 22z"
          />
          <path
            fill="currentColor"
            d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H2.9C2.3 8.8 2 10.4 2 12s.3 3.2.9 4.5l3.4-2.6z"
          />
          <path
            fill="currentColor"
            d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.5l3.4 2.6c.8-2.4 3.1-4.2 5.7-4.2z"
          />
        </svg>
        <span>{isRedirecting ? "Redirigiendo..." : label}</span>
      </Button>
      {displayError ? (
        <p
          className="flex items-start gap-1.5 text-xs font-medium text-error-fg"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{displayError}</span>
        </p>
      ) : null}
    </div>
  );
}
