import { ClipboardList, ShieldCheck, Sun, User } from "lucide-react";
import { Link, NavLink } from "react-router";
import { ConnectionStatusPill, ThemeToggle } from "@/components/ui";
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

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] py-1 pr-1 text-ink hover:text-action transition-colors shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-action text-white">
              <Sun className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="text-base sm:text-lg font-bold tracking-tight">
              SolarKit
            </span>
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
            aria-label="Mis pedidos"
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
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
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                  isActive
                    ? "border-action bg-surface-subtle text-action"
                    : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin</span>
            </NavLink>
          ) : null}

          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                isActive
                  ? "border-action bg-surface-subtle text-action"
                  : "border-border-strong bg-surface text-ink hover:bg-surface-muted"
              }`
            }
          >
            <User className="h-4 w-4 shrink-0" />
            <span className="max-w-20 truncate">
              {isAuthenticated && user?.name
                ? user.name.split(" ")[0]
                : "Cuenta"}
            </span>
          </NavLink>

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
