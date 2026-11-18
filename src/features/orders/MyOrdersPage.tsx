import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import { Badge, Button } from "@/components/ui";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import type { QueuedOrder } from "@/lib/offlineDb";
import { useAuthStatus, useMyOrders } from "@/lib/data";
import {
  formatCurrency,
  formatOrderRelativeTime,
  formatOrderTimestamp,
  formatWattage,
  ORDER_STATUS_LABELS,
} from "@/lib/format";

export function MyOrdersPage({
  queuedOrders,
  isOnline,
  isSyncing,
  onFlushQueue,
  onRetryOrder,
  onDiscardOrder,
}: {
  queuedOrders: QueuedOrder[];
  isOnline: boolean;
  isSyncing: boolean;
  onFlushQueue: () => Promise<number>;
  onRetryOrder: (clientOrderId: string) => Promise<boolean>;
  onDiscardOrder: (clientOrderId: string) => Promise<void>;
}) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStatus();
  const { orders, isLoading: isOrdersLoading } = useMyOrders(
    isAuthenticated && isOnline,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-action hover:underline mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al catálogo</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Mis pedidos
          </h1>
          <p className="text-sm text-ink-muted">
            Estado en tiempo real de tus kits enviados y pedidos pendientes en cola local.
          </p>
        </div>

        {queuedOrders.length > 0 && isOnline ? (
          <Button
            variant="secondary"
            size="sm"
            isLoading={isSyncing}
            onClick={() => void onFlushQueue()}
          >
            <RefreshCw
              className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`}
            />
            <span>{isSyncing ? "Sincronizando..." : "Sincronizar ahora"}</span>
          </Button>
        ) : null}
      </div>

      {queuedOrders.length > 0 ? (
        <section aria-label="Pedidos pendientes de envío" className="space-y-3">
          <h2 className="text-base font-bold text-ink">
            Cola sin conexión ({queuedOrders.length})
          </h2>

          {queuedOrders.map((queued) => {
            const isError = queued.status === "error";
            return (
              <article
                key={queued.clientOrderId}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isError ? (
                        <Badge
                          tone="error"
                          icon={<AlertCircle className="h-3.5 w-3.5" />}
                        >
                          Error al sincronizar
                        </Badge>
                      ) : (
                        <Badge
                          tone="warning"
                          icon={<Clock className="h-3.5 w-3.5" />}
                        >
                          En cola local
                        </Badge>
                      )}
                      <span className="text-xs text-ink-muted">
                        Guardado {formatOrderRelativeTime(queued.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatWattage(queued.totalWattage)} ·{" "}
                      {queued.montaje ? "Con montaje" : "Sin montaje"}
                    </p>
                  </div>

                  <span className="text-lg font-bold text-ink tabular-nums">
                    {formatCurrency(queued.total)}
                  </span>
                </div>

                <ul className="space-y-1 text-sm text-ink border-t border-border pt-2.5">
                  {queued.itemsSummary.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        <span className="font-semibold tabular-nums">
                          {item.qty}×
                        </span>{" "}
                        {item.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                        {formatCurrency(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                {isError && queued.errorMessage ? (
                  <p className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg">
                    {queued.errorMessage}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {isOnline ? (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={isSyncing}
                      onClick={() => void onRetryOrder(queued.clientOrderId)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reintentar envío</span>
                    </Button>
                  ) : null}
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    onClick={() => void onDiscardOrder(queued.clientOrderId)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Descartar</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}

      <section aria-label="Historial de pedidos confirmados" className="space-y-3">
        <h2 className="text-base font-bold text-ink">Pedidos confirmados</h2>

        {!isOnline ? (
          <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 text-sm text-ink-muted">
            Conéctate a internet para consultar el estado en vivo de tus pedidos ya enviados a la tienda.
          </div>
        ) : isAuthLoading ? (
          <div className="h-32 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
        ) : !isAuthenticated ? (
          <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
            <p className="text-sm text-ink-muted">
              Inicia sesión con Google para ver los pedidos asociados a tu cuenta.
            </p>
            <GoogleSignInButton />
          </div>
        ) : isOrdersLoading ? (
          <div className="space-y-3">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
              />
            ))}
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-ink">
                Todavía no confirmaste pedidos
              </p>
              <p className="text-sm text-ink-muted">
                Explora los equipos disponibles y arma tu kit solar cuando estés listo.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-action px-4 py-2 text-sm font-semibold text-white hover:bg-action-hover"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const isAttended = order.status === "atendido";
              return (
                <article
                  key={order._id}
                  className="rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          tone={isAttended ? "success" : "warning"}
                          icon={
                            isAttended ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {ORDER_STATUS_LABELS[order.status]}
                        </Badge>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {formatOrderTimestamp(order.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        {order.montaje
                          ? `Incluye montaje (${formatCurrency(order.montajeCost)})`
                          : "Retiro sin montaje"}
                      </p>
                    </div>

                    <span className="text-lg font-bold text-ink tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  <ul className="space-y-1.5 border-t border-border pt-3 text-sm text-ink">
                    {order.items.map((item) => (
                      <li
                        key={`${order._id}-${item.productId}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          <span className="font-semibold tabular-nums">
                            {item.qty}×
                          </span>{" "}
                          {item.name}
                        </span>
                        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                          {formatCurrency(item.unitPrice * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
