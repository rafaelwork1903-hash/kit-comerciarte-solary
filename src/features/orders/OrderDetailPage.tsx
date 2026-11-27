import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileSearch,
  Printer,
  ShieldCheck,
  Sun,
  Tag,
  Wrench,
  Zap,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router";
import { Badge, BrandLogo, Button, OrderStatusBadge } from "@/components/ui";
import { AuthSection } from "@/features/auth/AuthSection";
import {
  useAuthStatus,
  useCurrentUser,
  useOrderById,
  type AdminOrder,
  type Order,
} from "@/lib/data";
import {
  buildOrderInvoiceModel,
  enrichPlainOrderForViewer,
  exportOrderInvoicePdf,
  printOrderInvoice,
} from "./invoice";

type OrderDetailLocationState = {
  from?: "/admin" | "/pedidos";
  fallbackOrder?: Order | AdminOrder;
} | null;

export function OrderDetailPage({ isOnline }: { isOnline: boolean }) {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const routeState = (location.state as OrderDetailLocationState) ?? null;

  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStatus();
  const { user } = useCurrentUser();
  const { order: liveOrder, isLoading: isOrderLoading } = useOrderById(
    orderId,
    isAuthenticated && isOnline,
  );

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fallbackOrder =
    routeState?.fallbackOrder && routeState.fallbackOrder._id === orderId
      ? enrichPlainOrderForViewer(routeState.fallbackOrder, user)
      : undefined;

  const resolvedOrder =
    liveOrder !== undefined ? liveOrder : fallbackOrder ?? undefined;

  const isAdminContext =
    routeState?.from === "/admin" ||
    (routeState?.from === undefined &&
      user?.role === "admin" &&
      resolvedOrder !== undefined &&
      resolvedOrder !== null &&
      resolvedOrder.userId !== user._id);
  const backPath = isAdminContext ? "/admin" : "/pedidos";
  const backLabel = isAdminContext
    ? "Volver a administración"
    : "Volver a mis pedidos";

  async function handleExportPdf(orderToExport: AdminOrder) {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      const model = buildOrderInvoiceModel(orderToExport);
      await exportOrderInvoicePdf(model);
    } catch {
      setExportError(
        "No pudimos generar el archivo PDF en este momento. También puedes usar «Imprimir factura» y elegir «Guardar como PDF».",
      );
    } finally {
      setIsExportingPdf(false);
    }
  }

  if (!isOnline && !resolvedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Link
          to={backPath}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6 text-sm text-ink-muted shadow-[var(--shadow-card)]">
          Conéctate a internet para cargar los detalles y la factura de este pedido.
        </div>
      </div>
    );
  }

  if (isAuthLoading || (isAuthenticated && isOrderLoading && !resolvedOrder)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
        <div className="h-11 w-48 animate-pulse rounded-[var(--radius-control)] bg-surface" />
        <div className="h-96 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
      </div>
    );
  }

  if (!isAuthenticated && !resolvedOrder) {
    return (
      <div className="mx-auto max-w-md px-4 py-8 space-y-5">
        <Link
          to={backPath}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <AuthSection
            title="Inicia sesión para ver la factura"
            description="Accede con la cuenta con la que realizaste el pedido o con la cuenta administradora de la tienda."
          />
        </section>
      </div>
    );
  }

  if (!resolvedOrder) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 space-y-5">
        <section className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
            <FileSearch className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-ink">Pedido no disponible</h1>
            <p className="text-sm text-ink-muted">
              No encontramos este pedido o tu cuenta actual no tiene permisos para consultarlo.
            </p>
          </div>
          <Link
            to={backPath}
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-action px-4 py-2 text-sm font-semibold text-white hover:bg-action-hover"
          >
            {backLabel}
          </Link>
        </section>
      </div>
    );
  }

  const invoice = buildOrderInvoiceModel(resolvedOrder);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backPath}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            onClick={() => printOrderInvoice(invoice.invoiceNumber)}
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir factura</span>
          </Button>

          <Button
            variant="primary"
            size="md"
            isLoading={isExportingPdf}
            onClick={() => void handleExportPdf(resolvedOrder)}
          >
            <Download className="h-4 w-4" />
            <span>{isExportingPdf ? "Exportando PDF..." : "Exportar PDF"}</span>
          </Button>
        </div>
      </div>

      {exportError ? (
        <div
          className="no-print flex items-start gap-2 rounded-[var(--radius-control)] border border-error-fg/30 bg-error-bg p-3 text-xs font-medium text-error-fg"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{exportError}</span>
        </div>
      ) : null}

      <article
        aria-label={`Factura ${invoice.invoiceNumber}`}
        className="invoice-sheet rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:p-8 shadow-[var(--shadow-card)] space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <BrandLogo variant="full" />
            <p className="text-xs text-ink-muted">
              Catálogo fotovoltaico y soluciones de energía solar
            </p>
          </div>

          <div className="space-y-1 sm:text-right">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
              Factura
            </h1>
            <p className="text-sm font-bold text-action tabular-nums">
              N.° {invoice.invoiceNumber}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              Emitida: {invoice.issuedAtLabel}
            </p>
            <div className="flex flex-wrap items-center sm:justify-end gap-2 pt-1">
              <OrderStatusBadge status={invoice.status} />
              {invoice.isKit ? (
                <Badge
                  tone="info"
                  icon={<Sun className="h-3.5 w-3.5" strokeWidth={2.2} />}
                >
                  Kit solar
                </Badge>
              ) : null}
              {invoice.hasAccessories ? (
                <Badge tone="neutral">Accesorios incluidos</Badge>
              ) : null}
            </div>
          </div>
        </div>

        {invoice.status === "cancelado" ? (
          <div
            className="rounded-[var(--radius-control)] bg-error-bg px-3.5 py-2.5 text-xs font-semibold text-error-fg tabular-nums"
            role="status"
          >
            {invoice.cancelledAtLabel
              ? `Pedido cancelado el ${invoice.cancelledAtLabel}. Los artículos fueron devueltos al stock.`
              : "Pedido cancelado por la tienda. Los artículos fueron devueltos al stock."}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-border pt-5 text-sm">
          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-ink">Datos del cliente</h2>
            <p className="font-semibold text-ink">{invoice.customer.name}</p>
            <p className="text-xs text-ink-muted tabular-nums">
              CI: <span className="text-ink font-medium">{invoice.customer.ci}</span> · Teléfono:{" "}
              <span className="text-ink font-medium">{invoice.customer.phone}</span>
            </p>
            <p className="text-xs text-ink-muted">
              Correo: <span className="text-ink font-medium">{invoice.customer.email}</span>
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-ink">
              Entrega e instalación
            </h2>
            <p className="text-xs text-ink-muted">
              Dirección:{" "}
              <span className="text-ink font-medium">
                {invoice.customer.address}
              </span>
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              Tensión de vivienda:{" "}
              <span className="text-ink font-semibold">
                {invoice.customer.houseVoltageLabel}
              </span>
            </p>
          </div>
        </div>

        <div className="border-t border-border pt-5 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-left text-xs font-semibold text-ink-muted">
                <th className="py-2.5 pl-3 pr-2 tabular-nums">Cant.</th>
                <th className="py-2.5 px-2">Equipo</th>
                <th className="py-2.5 px-2">Potencia</th>
                <th className="py-2.5 px-2 text-right tabular-nums">
                  P. unitario
                </th>
                <th className="py-2.5 pl-2 pr-3 text-right tabular-nums">
                  Importe
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoice.lines.map((line) => (
                <tr key={line.key} className="align-top">
                  <td className="py-3 pl-3 pr-2 font-bold text-ink tabular-nums whitespace-nowrap">
                    {line.qty}×
                  </td>
                  <td className="py-3 px-2">
                    <p className="font-semibold text-ink">{line.name}</p>
                    {line.categoryLabel ? (
                      <p className="text-xs text-ink-muted">
                        {line.categoryLabel}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    {line.hasWattage ? (
                      <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-info-bg px-2.5 py-0.5 text-xs font-semibold text-info-fg tabular-nums">
                        <Zap className="h-3 w-3" />
                        <span>{line.lineWattageLabel}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-ink-subtle">
                        Sin wataje
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right text-ink-muted tabular-nums whitespace-nowrap">
                    {line.unitPriceLabel}
                  </td>
                  <td className="py-3 pl-2 pr-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                    {line.lineTotalLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-border pt-5 items-start">
          <div>
            {invoice.wattageLines.length > 0 ? (
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-action" />
                  <span>Potencia desglosada por equipo</span>
                </h2>
                <ul className="space-y-1 text-xs text-ink-muted">
                  {invoice.wattageLines.map((wLine) => (
                    <li
                      key={`watt-${wLine.key}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        <strong className="text-ink tabular-nums">
                          {wLine.qty}×
                        </strong>{" "}
                        {wLine.name}
                      </span>
                      <span className="shrink-0 font-semibold text-ink tabular-nums">
                        {wLine.lineWattageLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3 text-ink-muted">
              <dt>{invoice.totals.subtotalLabel}</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {invoice.totals.subtotalAmount}
              </dd>
            </div>

            {invoice.totals.hasDiscount ? (
              <>
                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-success-bg px-2.5 py-1.5 text-xs font-semibold text-success-fg tabular-nums">
                  <dt className="inline-flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 shrink-0" />
                    <span>{invoice.totals.discountLabel}</span>
                  </dt>
                  <dd>{invoice.totals.discountAmount}</dd>
                </div>

                {invoice.totals.netEquipmentAmount ? (
                  <div className="flex items-center justify-between gap-3 text-ink-muted">
                    <dt>Importe neto equipos (tarifa Kit)</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {invoice.totals.netEquipmentAmount}
                    </dd>
                  </div>
                ) : null}
              </>
            ) : null}

            {invoice.totals.hasMontaje ? (
              <div className="flex items-center justify-between gap-3 text-ink-muted">
                <dt className="inline-flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-action shrink-0" />
                  <span>{invoice.totals.montajeLabel}</span>
                </dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {invoice.totals.montajeAmount}
                </dd>
              </div>
            ) : null}

            {invoice.totals.hasGarantia ? (
              <div className="flex items-center justify-between gap-3 text-ink-muted">
                <dt className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-action shrink-0" />
                  <span>{invoice.totals.garantiaLabel}</span>
                </dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {invoice.totals.garantiaAmount}
                </dd>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-base font-bold text-ink">
              <dt>Total del pedido (USD)</dt>
              <dd className="text-xl tabular-nums">
                {invoice.totals.totalAmount}
              </dd>
            </div>
          </dl>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-ink-subtle tabular-nums">
          <span>ComerciArte SolarKit · ID de pedido: {invoice.orderId}</span>
          <span>Precios expresados en USD</span>
        </footer>
      </article>
    </div>
  );
}
