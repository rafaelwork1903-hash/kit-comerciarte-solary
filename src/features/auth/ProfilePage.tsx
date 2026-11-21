import { useState } from "react";
import { ArrowLeft, LogOut, MapPin, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { Link } from "react-router";
import { Badge, Button } from "@/components/ui";
import {
  isUserProfileComplete,
  useAuthStatus,
  useCurrentUser,
  useGoogleAuth,
} from "@/lib/data";
import { HOUSE_VOLTAGE_LABELS } from "@/lib/format";
import { AuthSection } from "./AuthSection";
import { ProfileWizard } from "./ProfileWizard";

export function ProfilePage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStatus();
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const { signOut } = useGoogleAuth();
  const [isEditing, setIsEditing] = useState(false);

  if (isAuthLoading || (isAuthenticated && isUserLoading)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-8">
        <div className="h-44 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-8 space-y-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al catálogo</span>
        </Link>
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <AuthSection
            title="Tu cuenta ComerciArte SolarKit"
            description="Inicia sesión con Google o con tu correo y contraseña para confirmar tus pedidos o administrar la tienda."
          />
        </section>
      </div>
    );
  }

  const profileComplete = isUserProfileComplete(user);
  const showWizard = !profileComplete || isEditing;

  return (
    <div className="mx-auto max-w-xl px-4 py-6 space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-action hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Volver al catálogo</span>
      </Link>

      <section className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {user.image ? (
            <img
              src={user.image}
              alt={user.name || "Avatar"}
              className="h-12 w-12 rounded-full border border-border object-cover shrink-0"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-info-bg text-info-fg font-bold shrink-0">
              {(user.name || user.email || "S").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-ink truncate">
                {user.name || "Cliente ComerciArte SolarKit"}
              </h1>
              {user.role === "admin" ? (
                <Badge
                  tone="info"
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Administrador
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-ink-muted truncate">{user.email}</p>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void signOut()}>
          <LogOut className="h-4 w-4" />
          <span>Cerrar sesión</span>
        </Button>
      </section>

      {showWizard ? (
        <ProfileWizard
          user={user}
          title={
            profileComplete
              ? "Actualizar tus datos"
              : "Completa tus datos en 4 pasos"
          }
          onCompleted={() => setIsEditing(false)}
          onCancel={profileComplete ? () => setIsEditing(false) : undefined}
        />
      ) : (
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-success-fg" />
              <h2 className="text-base font-bold text-ink">
                Datos para tus pedidos
              </h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              Editar datos
            </Button>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border pt-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-ink-muted">Nombre</dt>
              <dd className="mt-0.5 font-medium text-ink">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-muted">Teléfono</dt>
              <dd className="mt-0.5 font-medium text-ink tabular-nums">
                {user.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-muted">CI</dt>
              <dd className="mt-0.5 font-medium text-ink tabular-nums">
                {user.ci}
              </dd>
            </div>
          </dl>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-ink-muted flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-ink-subtle" />
                <span>Dirección de la vivienda</span>
              </dt>
              <dd className="mt-0.5 font-medium text-ink">{user.address}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-muted flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-action" />
                <span>Corriente de la vivienda</span>
              </dt>
              <dd className="mt-0.5 font-medium text-ink tabular-nums">
                {user.houseVoltage
                  ? HOUSE_VOLTAGE_LABELS[user.houseVoltage]
                  : "No especificada"}
              </dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}
