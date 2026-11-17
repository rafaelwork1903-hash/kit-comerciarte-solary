import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  Phone,
  RotateCcw,
  Wrench,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import {
  useAllOrders,
  useUpdateOrderStatus,
  type OrderId,
  type OrderStatus,
} from "@/lib/data";
import {
  formatCurrency,
  formatOrderRelativeTime,
  formatOrderTimestamp,
  ORDER_STATUS_LABELS,
} from "@/lib/format";

export function AdminOrdersTab() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>(
    undefined,
  );
  const { orders, isLoading } = useAllOrders(statusFilter);
  const updateStatus = useUpdateOrderStatus();
  const [updatingId, setUpdatingId] = useState<OrderId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleToggleStatus(orderId: OrderId, currentStatus: OrderStatus) {
    const nextStatus: OrderStatus =
      currentStatus === "pendiente" ? "atendido" : "pendiente";
    setActionError(null);
    setUpdatingId(orderId);
    try {
      await updateStatus({ orderId, status: nextStatus });
    } catch {
      setActionError("No pudimos actualizar el estado del pedido.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2" role="tablist" aria-label="Filtrar pedidos por estado">
          {[
            { label: "Todos", value: undefined },
            { label: "Pendientes", value: "pendiente" as const },
            { label: "Atendidos", value: "atendido" as const },
          ].map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(option.value)}
                className={`min-h-10 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-action text-white border-action"
                    : "bg-surface text-ink-muted border-border-strong hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-ink-muted tabular-nums">
          {orders ? `${orders.length} pedidos` : "Cargando..."}
        </span>
      </div>

      {actionError ? (
        <p
          className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg"
          role="alert"
        >
          {actionError}
        </p>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
            />
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center space-y-2 shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
            <Inbox className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-ink">
            No hay pedidos en esta bandeja
          </p>
          <p className="text-sm text-ink-muted">
            Los nuevos kits confirmados por clientes aparecerán aquí automáticamente en tiempo real.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isAttended = order.status === "atendido";
            const isUpdating = updatingId === order._id;

            return (
              <article
                key={order._id}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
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
                      <span className="text-xs font-medium text-ink-muted">
                        {formatOrderRelativeTime(order.createdAt)} ·{" "}
                        <span className="tabular-nums">
                          {formatOrderTimestamp(order.createdAt)}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-bold text-ink">
                        {order.customer?.name || "Cliente sin nombre"}
                      </span>
                      {order.customer?.ci ? (
                        <span className="text-xs text-ink-muted tabular-nums">
                          CI: {order.customer.ci}
                        </span>
                      ) : null}
                      {order.customer?.phone ? (
                        <a
                          href={`tel:${order.customer.phone}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-action hover:underline tabular-nums"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{order.customer.phone}</span>
                        </a>
                      ) : null}
                      {order.customer?.email ? (
                        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                          <Mail className="h-3.5 w-3.5" />
                          <span>{order.customer.email}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-xs text-ink-muted">Total</span>
                    <span className="text-xl font-bold text-ink tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5 border-t border-border pt-3 text-sm">
                  {order.items.map((item) => (
                    <li
                      key={`${order._id}-${item.productId}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-ink">
                        <strong className="tabular-nums">{item.qty}×</strong>{" "}
                        {item.name}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatCurrency(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                  {order.montaje ? (
                    <li className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-ink">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Wrench className="h-3.5 w-3.5 text-action" />
                        <span>Montaje profesional incluido</span>
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatCurrency(order.montajeCost)}
                      </span>
                    </li>
                  ) : null}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-ink-muted tabular-nums">
                    Subtotal equipos: {formatCurrency(order.subtotal)}
                  </span>

                  <Button
                    variant={isAttended ? "secondary" : "confirm"}
                    size="sm"
                    isLoading={isUpdating}
                    onClick={() =>
                      void handleToggleStatus(order._id, order.status)
                    }
                  >
                    {isAttended ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reabrir como pendiente</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Marcar como atendido</span>
                      </>
                    )}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
