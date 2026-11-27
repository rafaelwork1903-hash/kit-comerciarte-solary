import { useState } from "react";
import {
  ArrowLeft,
  Inbox,
  Package,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui";
import { AuthSection } from "@/features/auth/AuthSection";
import { useAllOrders, useAuthStatus, useCurrentUser } from "@/lib/data";
import { AdminInventoryTab } from "./AdminInventoryTab";
import { AdminKitAccessoriesTab } from "./AdminKitAccessoriesTab";
import { AdminOrdersTab } from "./AdminOrdersTab";

type AdminSection = "orders" | "inventory" | "kitAccessories";

function AdminPendingBadge({ enabled }: { enabled: boolean }) {
  const { orders } = useAllOrders("pendiente", enabled);
  if (!orders || orders.length === 0) {
    return null;
  }
  return (
    <Badge tone="warning">
      <span className="tabular-nums">{orders.length}</span>
    </Badge>
  );
}

export function AdminPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStatus();
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const [section, setSection] = useState<AdminSection>("orders");

  if (isAuthLoading || (isAuthenticated && isUserLoading)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        <div className="h-12 w-64 animate-pulse rounded-[var(--radius-control)] bg-surface" />
        <div className="h-64 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 space-y-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al catálogo</span>
        </Link>
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <AuthSection
            title="Panel de administración"
            description="Inicia sesión con la cuenta administradora de la tienda para gestionar inventario y atender pedidos."
          />
        </section>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-4 py-10 space-y-5">
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-fg">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-ink">Acceso restringido</h1>
            <p className="text-sm text-ink-muted">
              Tu cuenta ({user.email}) tiene perfil de cliente. El acceso a inventario y bandeja de pedidos es exclusivo de administración.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-action px-4 py-2 text-sm font-semibold text-white hover:bg-action-hover"
          >
            Volver al catálogo
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Administración de tienda
          </h1>
          <p className="text-sm text-ink-muted">
            Bandeja de pedidos en tiempo real, inventario con precios minoristas/mayoristas y reglas de accesorios para Kits Solares.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ver vista cliente</span>
        </Link>
      </div>

      <nav
        aria-label="Secciones de administración"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-border pb-3"
      >
        <button
          type="button"
          onClick={() => setSection("orders")}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            section === "orders"
              ? "bg-action text-white"
              : "bg-surface text-ink-muted border border-border-strong hover:bg-surface-muted hover:text-ink"
          }`}
        >
          <Inbox className="h-4 w-4" />
          <span>Bandeja de pedidos</span>
          <AdminPendingBadge enabled={user.role === "admin"} />
        </button>

        <button
          type="button"
          onClick={() => setSection("inventory")}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            section === "inventory"
              ? "bg-action text-white"
              : "bg-surface text-ink-muted border border-border-strong hover:bg-surface-muted hover:text-ink"
          }`}
        >
          <Package className="h-4 w-4" />
          <span>Inventario</span>
        </button>

        <button
          type="button"
          onClick={() => setSection("kitAccessories")}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            section === "kitAccessories"
              ? "bg-action text-white"
              : "bg-surface text-ink-muted border border-border-strong hover:bg-surface-muted hover:text-ink"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Accesorios de kits</span>
        </button>
      </nav>

      {section === "orders" ? <AdminOrdersTab /> : null}
      {section === "inventory" ? <AdminInventoryTab /> : null}
      {section === "kitAccessories" ? <AdminKitAccessoriesTab /> : null}
    </div>
  );
}
