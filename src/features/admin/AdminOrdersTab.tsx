import { useState } from "react";
import {
  Ban,
  CheckCircle2,
  FileText,
  Inbox,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sun,
  Tag,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { Badge, Button, OrderStatusBadge } from "@/components/ui";
import {
  hasComplementaryKitItems,
  isCurrentMontajeRateOrder,
  isKitComposition,
  resolveDiscountPercentage,
  useAllOrders,
  useCancelOrder,
  useRemoveOrder,
  useUpdateOrderStatus,
  type ActiveOrderStatus,
  type AdminOrder,
  type OrderId,
  type OrderStatus,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import {
  formatCurrency,
  formatLabelWithPercentage,
  formatOrderRelativeTime,
  formatOrderTimestamp,
  formatWattage,
  HOUSE_VOLTAGE_LABELS,
} from "@/lib/format";

type PendingOrderAction = {
  orderId: OrderId;
  kind: "cancel" | "delete";
};

const FILTER_TABS: Array<{ label: string; value: OrderStatus | undefined }> = [
  { label: "Todos", value: undefined },
  { label: "Pendientes", value: "pendiente" },
  { label: "Atendidos", value: "atendido" },
  { label: "Cancelados", value: "cancelado" },
];

function OrderActions({
  order,
  isBusy,
  pendingAction,
  onRequestAction,
  onAbortAction,
  onToggleStatus,
  onConfirmCancel,
  onConfirmDelete,
}: {
  order: AdminOrder;
  isBusy: boolean;
  pendingAction: PendingOrderAction | null;
  onRequestAction: (kind: "cancel" | "delete") => void;
  onAbortAction: () => void;
  onToggleStatus: () => void;
  onConfirmCancel: () => void;
  onConfirmDelete: () => void;
}) {
  const customerLabel = order.customer?.name || "cliente";

  if (pendingAction?.orderId === order._id) {
    const isCanceling = pendingAction.kind === "cancel";
    const promptText = isCanceling
      ? "¿Cancelar este pedido? Los artículos volverán al stock."
      : order.status === "cancelado"
        ? "¿Eliminar este pedido cancelado permanentemente?"
        : "¿Eliminar este pedido? Los artículos volverán al stock.";

    return (
      <div className="flex flex-wrap items-center justify-end gap-2 rounded-[var(--radius-control)] border border-error-fg/30 bg-error-bg/50 px-3 py-2">
        <span className="text-xs font-semibold text-error-fg">
          {promptText}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="danger"
            size="sm"
            isLoading={isBusy}
            onClick={isCanceling ? onConfirmCancel : onConfirmDelete}
          >
            {isCanceling ? "Confirmar cancelación" : "Confirmar borrado"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isBusy}
            onClick={onAbortAction}
          >
            Volver
          </Button>
        </div>
      </div>
    );
  }

  if (order.status === "cancelado") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-ink-muted">
          Artículos devueltos al stock
        </span>
        <Button
          variant="dangerOutline"
          size="sm"
          disabled={isBusy}
          onClick={() => onRequestAction("delete")}
          aria-label={`Eliminar pedido de ${customerLabel}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Eliminar</span>
        </Button>
      </div>
    );
  }

  const isAttended = order.status === "atendido";

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        variant={isAttended ? "secondary" : "confirm"}
        size="sm"
        isLoading={isBusy}
        onClick={onToggleStatus}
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

      <Button
        variant="secondary"
        size="sm"
        disabled={isBusy}
        onClick={() => onRequestAction("cancel")}
      >
        <Ban className="h-3.5 w-3.5 text-error-fg" />
        <span>Cancelar pedido</span>
      </Button>

      <Button
        variant="dangerOutline"
        size="sm"
        disabled={isBusy}
        onClick={() => onRequestAction("delete")}
        aria-label={`Eliminar pedido de ${customerLabel}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export function AdminOrdersTab() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>(
    undefined,
  );
  const { orders, isLoading } = useAllOrders(statusFilter);
  const updateStatus = useUpdateOrderStatus();
  const cancelOrder = useCancelOrder();
  const removeOrder = useRemoveOrder();

  const [busyOrderId, setBusyOrderId] = useState<OrderId | null>(null);
  const [pendingAction, setPendingAction] =
    useState<PendingOrderAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function runOrderAction(
    orderId: OrderId,
    fallbackError: string,
    task: () => Promise<unknown>,
  ) {
    setActionError(null);
    setBusyOrderId(orderId);
    try {
      await task();
      setPendingAction(null);
    } catch (err) {
      setActionError(extractConvexErrorMessage(err, fallbackError));
    } finally {
      setBusyOrderId(null);
    }
  }

  function handleToggleStatus(
    orderId: OrderId,
    currentStatus: ActiveOrderStatus,
  ) {
    const nextStatus: ActiveOrderStatus =
      currentStatus === "pendiente" ? "atendido" : "pendiente";
    void runOrderAction(
      orderId,
      "No pudimos actualizar el estado del pedido.",
      () => updateStatus({ orderId, status: nextStatus }),
    );
  }

  function handleConfirmCancel(orderId: OrderId) {
    void runOrderAction(
      orderId,
      "No pudimos cancelar el pedido ni restaurar el stock.",
      () => cancelOrder(orderId),
    );
  }

  function handleConfirmDelete(orderId: OrderId) {
    void runOrderAction(
      orderId,
      "No pudimos eliminar el pedido.",
      () => removeOrder(orderId),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filtrar pedidos por estado"
        >
          {FILTER_TABS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(option.value)}
                className={`min-h-11 sm:min-h-10 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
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
            const isBusy = busyOrderId === order._id;
            const isKit = order.isKit ?? isKitComposition(order.items);
            const hasAccessories =
              isKit && hasComplementaryKitItems(order.items);
            const discountPct = resolveDiscountPercentage(order);
            const isSevenPercentMontaje = isCurrentMontajeRateOrder(order);
            const customerAddress =
              order.customer?.address ?? order.deliveryAddress ?? null;
            const customerVoltage =
              order.customer?.houseVoltage ?? order.houseVoltage ?? null;

            return (
              <article
                key={order._id}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <OrderStatusBadge status={order.status} />
                      {isKit ? (
                        <Badge
                          tone="info"
                          icon={<Sun className="h-3.5 w-3.5" strokeWidth={2.2} />}
                        >
                          Kit solar
                        </Badge>
                      ) : null}
                      {hasAccessories ? (
                        <Badge tone="neutral">Accesorios incluidos</Badge>
                      ) : null}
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

                    {customerAddress || customerVoltage ? (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                        {customerAddress ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-ink-subtle shrink-0" />
                            <span>{customerAddress}</span>
                          </span>
                        ) : null}
                        {customerVoltage ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
                            <Zap className="h-3.5 w-3.5 text-action shrink-0" />
                            <span>
                              Vivienda: {HOUSE_VOLTAGE_LABELS[customerVoltage]}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    ) : null}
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
                        {item.wattage && item.wattage > 0 ? (
                          <span className="ml-2 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-fg tabular-nums">
                            <Zap className="h-3 w-3" />
                            {formatWattage(item.wattage * item.qty)}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatCurrency(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                  {order.discount && order.discount > 0 ? (
                    <li className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-success-fg">
                      <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                        <Tag className="h-3.5 w-3.5" />
                        <span>
                          {formatLabelWithPercentage(
                            "Descuento Kit Solar",
                            discountPct,
                          )}
                        </span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums">
                        -{formatCurrency(order.discount)}
                      </span>
                    </li>
                  ) : null}
                  {order.montaje ? (
                    <li className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-ink">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Wrench className="h-3.5 w-3.5 text-action" />
                        <span>
                          {isSevenPercentMontaje
                            ? "Montaje profesional incluido (7%)"
                            : "Montaje profesional incluido"}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatCurrency(order.montajeCost)}
                      </span>
                    </li>
                  ) : null}
                  {order.garantia && order.garantiaCost ? (
                    <li className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-ink">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 text-action" />
                        <span>Garantía extendida del kit (5%)</span>
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {formatCurrency(order.garantiaCost)}
                      </span>
                    </li>
                  ) : null}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs text-ink-muted tabular-nums">
                      {order.discount && order.discount > 0
                        ? "Subtotal minorista"
                        : "Subtotal equipos"}
                      : {formatCurrency(order.subtotal)}
                    </span>
                    <Link
                      to={`/pedidos/${order._id}`}
                      state={{ from: "/admin", fallbackOrder: order }}
                      className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5 text-action" />
                      <span>Ver factura</span>
                    </Link>
                  </div>

                  <OrderActions
                    order={order}
                    isBusy={isBusy}
                    pendingAction={pendingAction}
                    onRequestAction={(kind) => {
                      setActionError(null);
                      setPendingAction({ orderId: order._id, kind });
                    }}
                    onAbortAction={() => setPendingAction(null)}
                    onToggleStatus={() => {
                      if (order.status !== "cancelado") {
                        handleToggleStatus(order._id, order.status);
                      }
                    }}
                    onConfirmCancel={() => handleConfirmCancel(order._id)}
                    onConfirmDelete={() => handleConfirmDelete(order._id)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
