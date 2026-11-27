import {
  AlertCircle,
  ArrowLeft,
  Clock,
  FileText,
  RefreshCw,
  ShoppingBag,
  Sun,
  Tag,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import { Badge, Button, OrderStatusBadge } from "@/components/ui";
import { AuthSection } from "@/features/auth/AuthSection";
import { formatInvoiceNumber } from "./invoice";
import type { QueuedOrder } from "@/lib/offlineDb";
import {
  hasComplementaryKitItems,
  isCurrentMontajeRateOrder,
  isKitComposition,
  resolveDiscountPercentage,
  useAuthStatus,
  useMyOrders,
} from "@/lib/data";
import {
  formatCurrency,
  formatLabelWithPercentage,
  formatOrderRelativeTime,
  formatOrderTimestamp,
  formatWattage,
} from "@/lib/format";

function OrderSavingsRow({
  discount,
  discountPercentage,
}: {
  discount: number;
  discountPercentage: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-fg tabular-nums">
      <span className="inline-flex items-center gap-1.5">
        <Tag className="h-3.5 w-3.5 shrink-0" />
        <span>
          {formatLabelWithPercentage("Ahorro Kit Solar", discountPercentage)}
        </span>
      </span>
      <span>-{formatCurrency(discount)}</span>
    </div>
  );
}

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
            const isKit =
              queued.isKit ?? isKitComposition(queued.itemsSummary);
            const hasAccessories =
              isKit && hasComplementaryKitItems(queued.itemsSummary);
            const queuedDiscountPct = resolveDiscountPercentage(queued);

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
                      {isKit ? (
                        <Badge
                          tone="info"
                          icon={<Sun className="h-3.5 w-3.5" />}
                        >
                          Kit solar
                        </Badge>
                      ) : null}
                      {hasAccessories ? (
                        <Badge tone="neutral">Accesorios incluidos</Badge>
                      ) : null}
                      <span className="text-xs text-ink-muted">
                        Guardado {formatOrderRelativeTime(queued.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {queued.montaje
                        ? `Con montaje${isCurrentMontajeRateOrder(queued) ? " 7%" : ""}${queued.montajeCost > 0 ? ` (${formatCurrency(queued.montajeCost)})` : ""}`
                        : "Sin montaje"}
                      {queued.garantia
                        ? ` · Garantía 5%${queued.garantiaCost && queued.garantiaCost > 0 ? ` (${formatCurrency(queued.garantiaCost)})` : ""}`
                        : ""}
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
                        {item.wattage > 0 ? (
                          <span className="ml-1.5 text-xs font-medium text-info-fg tabular-nums">
                            ({formatWattage(item.wattage * item.qty)})
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                        {formatCurrency(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                {queued.discount && queued.discount > 0 ? (
                  <OrderSavingsRow
                    discount={queued.discount}
                    discountPercentage={queuedDiscountPct}
                  />
                ) : null}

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
          <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <AuthSection
              title="Inicia sesión"
              description="Accede con Google o tu correo y contraseña para consultar tus pedidos confirmados."
            />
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
              const isKit = order.isKit ?? isKitComposition(order.items);
              const hasAccessories =
                isKit && hasComplementaryKitItems(order.items);
              const isCancelled = order.status === "cancelado";
              const discountPct = resolveDiscountPercentage(order);

              return (
                <article
                  key={order._id}
                  className="rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <OrderStatusBadge status={order.status} />
                        {isKit ? (
                          <Badge
                            tone="info"
                            icon={<Sun className="h-3.5 w-3.5" />}
                          >
                            Kit solar
                          </Badge>
                        ) : null}
                        {hasAccessories ? (
                          <Badge tone="neutral">Accesorios incluidos</Badge>
                        ) : null}
                        <span className="text-xs text-ink-muted tabular-nums">
                          {formatOrderTimestamp(order.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {isCancelled
                          ? "Pedido cancelado por la tienda"
                          : order.montaje
                            ? `Incluye montaje${isCurrentMontajeRateOrder(order) ? " 7%" : ""} (${formatCurrency(order.montajeCost)})`
                            : "Retiro sin montaje"}
                        {!isCancelled && order.garantia && order.garantiaCost
                          ? ` · Garantía 5% (${formatCurrency(order.garantiaCost)})`
                          : ""}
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
                          {item.wattage && item.wattage > 0 ? (
                            <span className="ml-1.5 text-xs font-medium text-info-fg tabular-nums">
                              ({formatWattage(item.wattage * item.qty)})
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                          {formatCurrency(item.unitPrice * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {!isCancelled && order.discount && order.discount > 0 ? (
                    <OrderSavingsRow
                      discount={order.discount}
                      discountPercentage={discountPct}
                    />
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                    <span className="text-xs font-medium text-ink-muted tabular-nums">
                      Factura N.° {formatInvoiceNumber(order._id, order.createdAt)}
                    </span>
                    <Link
                      to={`/pedidos/${order._id}`}
                      state={{ from: "/pedidos", fallbackOrder: order }}
                      className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5 text-action" />
                      <span>Ver detalle y factura</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
