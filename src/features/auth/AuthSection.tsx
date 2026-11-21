import { BrandLogo } from "@/components/ui";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { PasswordAuthForm } from "./PasswordAuthForm";

export function AuthSection({
  title = "Inicia sesión en ComerciArte SolarKit",
  description = "Accede para gestionar tus kits solares, confirmar pedidos o administrar la tienda.",
  onSuccess,
}: {
  title?: string;
  description?: string;
  onSuccess?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <BrandLogo variant="full" />
        {title ? (
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {description ? (
              <p className="text-sm text-ink-muted">{description}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <GoogleSignInButton fullWidth />

      <div className="relative flex items-center justify-center my-3">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <span className="relative bg-surface px-3 text-xs font-semibold text-ink-muted">
          o con correo y contraseña
        </span>
      </div>

      <PasswordAuthForm onSuccess={onSuccess} />
    </div>
  );
}
