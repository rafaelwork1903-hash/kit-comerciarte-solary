import { ClipboardList, ShieldCheck, User } from "lucide-react";
import { Link, NavLink } from "react-router";
import { BrandLogo, ConnectionStatusPill, ThemeToggle } from "@/components/ui";
import { useAuthStatus, useCurrentUser } from "@/lib/data";

export function TopHeader({
  isOnline,
  pendingCount,
}: {
  isOnline: boolean;
  pendingCount: number;
}) {
  const { isAuthenticated } = useAuthStatus();
  const { user } = useCurrentUser();
  const accountDisplayName =
    isAuthenticated && user?.name ? user.name.split(" ")[0] : "Cuenta";
  const accountAriaLabel =
    isAuthenticated && user?.name
      ? `Mi cuenta (${user.name})`
      : "Mi cuenta";
  const ordersAriaLabel =
    pendingCount > 0
      ? `Mis pedidos (${pendingCount} pendientes)`
      : "Mis pedidos";

  return (
    <header className="no-print sticky top-0 z-40 h-14 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-4">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <Link
            to="/"
            aria-label="ComerciArte SolarKit — Ir al catálogo"
            className="flex min-h-11 items-center rounded-[var(--radius-control)] py-1 text-ink hover:text-action transition-colors min-w-0"
          >
            <BrandLogo variant="header" />
          </Link>

          <ConnectionStatusPill
            isOnline={isOnline}
            pendingCount={pendingCount}
            compact
          />
        </div>

        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-1 sm:gap-2 shrink-0"
        >
          <NavLink
            to="/pedidos"
            aria-label={ordersAriaLabel}
            className={({ isActive }) =>
              `inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-[var(--radius-control)] px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                isActive
                  ? "border-action bg-surface-subtle text-action"
                  : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"
              }`
            }
          >
            <ClipboardList className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Pedidos</span>
            {pendingCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-bg px-1.5 text-xs font-bold text-warning-fg tabular-nums">
                {pendingCount}
              </span>
            ) : null}
          </NavLink>

          {user?.role === "admin" ? (
            <NavLink
              to="/admin"
              aria-label="Admin"
              title="Panel de administración"
              className={({ isActive }) =>
                `inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-[var(--radius-control)] px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                  isActive
                    ? "border-action bg-surface-subtle text-action"
                    : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Admin</span>
            </NavLink>
          ) : null}

          <NavLink
            to="/perfil"
            aria-label={accountAriaLabel}
            className={({ isActive }) =>
              `inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-[var(--radius-control)] px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                isActive
                  ? "border-action bg-surface-subtle text-action"
                  : "border-border-strong bg-surface text-ink hover:bg-surface-muted"
              }`
            }
          >
            <User className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline max-w-20 truncate">
              {accountDisplayName}
            </span>
          </NavLink>

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
