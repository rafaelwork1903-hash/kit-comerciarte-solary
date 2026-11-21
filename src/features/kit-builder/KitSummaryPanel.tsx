import {
  Minus,
  Plus,
  ShieldCheck,
  Sun,
  Tag,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { CheckoutSection } from "@/features/checkout/CheckoutSection";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import {
  calculateMontajeCost,
  DEFAULT_KIT_PRICING,
  GARANTIA_RATE,
  isMontajeConfigured,
  roundCurrency,
  type KitPricingConfig,
} from "@/lib/data";
import {
  formatCompactWattage,
  formatCurrency,
  formatLabelWithPercentage,
  formatPercentage,
  formatWattage,
  getProductTypeSingular,
} from "@/lib/format";
import { calculateKitSummary, useKitStore } from "@/stores/kitStore";

export function KitSummaryPanel({
  kitPricing,
  isOnline,
  enqueueOrder,
  onOrderConfirmed,
  flat = false,
}: {
  kitPricing: KitPricingConfig | null;
  isOnline: boolean;
  enqueueOrder: (draft: EnqueueOrderDraft) => Promise<unknown>;
  onOrderConfirmed?: () => void;
  flat?: boolean;
}) {
  const items = useKitStore((state) => state.items);
  const montaje = useKitStore((state) => state.montaje);
  const garantia = useKitStore((state) => state.garantia);
  const setQuantity = useKitStore((state) => state.setQuantity);
  const removeProduct = useKitStore((state) => state.removeProduct);
  const toggleMontaje = useKitStore((state) => state.toggleMontaje);
  const toggleGarantia = useKitStore((state) => state.toggleGarantia);
  const clearKit = useKitStore((state) => state.clearKit);

  const effectivePricing = kitPricing ?? DEFAULT_KIT_PRICING;
  const summary = calculateKitSummary(
    items,
    montaje,
    garantia,
    effectivePricing,
  );
  const canOfferMontaje =
    summary.isKit && isMontajeConfigured(effectivePricing);
  const montajePreviewCost = calculateMontajeCost(
    summary.panelCount,
    effectivePricing,
  );
  const garantiaPreviewCost = roundCurrency(
    (summary.subtotal - summary.discount + montajePreviewCost) * GARANTIA_RATE,
  );

  const wattageItems = items.filter((entry) => entry.product.wattage > 0);

  return (
    <section
      aria-label="Resumen de tu kit solar"
      className={
        flat
          ? "space-y-4"
          : "rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4"
      }
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-ink">Tu Kit Solar</h2>
            {summary.isKit ? (
              <Badge
                tone="info"
                icon={<Sun className="h-3.5 w-3.5" strokeWidth={2.2} />}
              >
                Kit solar
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-ink-muted tabular-nums">
            {summary.itemCount === 0
              ? "Sin equipos agregados"
              : `${summary.itemCount} ${summary.itemCount === 1 ? "equipo" : "equipos"}${summary.panelCount > 0 ? ` · ${summary.panelCount} ${summary.panelCount === 1 ? "panel" : "paneles"}` : ""}`}
          </p>
        </div>

        {items.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={clearKit}>
            Vaciar
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="py-5 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-info-bg text-info-fg">
            <Zap className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-ink">
            Arma tu sistema paso a paso
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            Combina paneles, inversor y batería para formar un Kit Solar con descuento, montaje por cantidad de paneles y garantía.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border max-h-72 overflow-y-auto pr-1">
          {items.map(({ product, qty }) => (
            <li
              key={product._id}
              className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-semibold text-ink leading-snug">
                  {product.name}
                </p>
                <p className="text-xs text-ink-muted tabular-nums">
                  {formatCurrency(product.price)} c/u ·{" "}
                  {getProductTypeSingular(product.type)}
                </p>
                {product.wattage > 0 ? (
                  <p className="text-xs font-semibold text-info-fg tabular-nums">
                    Potencia:{" "}
                    {qty > 1
                      ? `${qty} × ${formatCompactWattage(product.wattage)} = ${formatWattage(product.wattage * qty)}`
                      : formatWattage(product.wattage)}
                  </p>
                ) : (
                  <p className="text-xs text-ink-subtle">
                    Sin wataje ({getProductTypeSingular(product.type)})
                  </p>
                )}

                <div className="flex items-center gap-2 pt-0.5">
                  <div className="inline-flex items-center rounded-[var(--radius-control)] border border-border-strong bg-surface">
                    <button
                      type="button"
                      onClick={() => setQuantity(product._id, qty - 1)}
                      aria-label={`Quitar una unidad de ${product.name}`}
                      className="flex h-11 w-11 items-center justify-center text-ink hover:bg-surface-muted rounded-l-[var(--radius-control)] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-bold text-ink tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= product.stock}
                      onClick={() => setQuantity(product._id, qty + 1)}
                      aria-label={`Agregar otra unidad de ${product.name}`}
                      className="flex h-11 w-11 items-center justify-center text-ink hover:bg-surface-muted disabled:opacity-40 rounded-r-[var(--radius-control)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeProduct(product._id)}
                    aria-label={`Eliminar ${product.name} del kit`}
                    className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] text-ink-subtle hover:bg-error-bg hover:text-error-fg transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                {formatCurrency(product.price * qty)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 ? (
        <>
          {wattageItems.length > 0 ? (
            <div className="border-t border-border pt-3 space-y-1.5">
              <p className="text-xs font-bold text-ink flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-action" />
                <span>Potencia desglosada por equipo</span>
              </p>
              <ul className="space-y-1 text-xs">
                {wattageItems.map(({ product, qty }) => (
                  <li
                    key={`watt-${product._id}`}
                    className="flex items-center justify-between gap-2 text-ink-muted"
                  >
                    <span className="truncate">
                      <strong className="text-ink tabular-nums">{qty}×</strong>{" "}
                      {product.name}
                    </span>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">
                      {formatWattage(product.wattage * qty)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.isKit ? (
            canOfferMontaje ? (
              <div className="border-t border-border pt-3 space-y-2.5">
                <label className="flex min-h-11 items-start justify-between gap-3 cursor-pointer">
                  <span className="flex items-start gap-2.5">
                    <Wrench className="h-4 w-4 text-action shrink-0 mt-0.5" />
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        Incluir montaje e instalación
                      </span>
                      <span className="block text-xs text-ink-muted tabular-nums">
                        Tarifa según {summary.panelCount}{" "}
                        {summary.panelCount === 1 ? "panel" : "paneles"} en el kit
                      </span>
                    </span>
                  </span>

                  <span className="flex items-center gap-2.5 shrink-0 pt-0.5">
                    <span className="text-xs font-bold text-ink tabular-nums">
                      +{formatCurrency(montajePreviewCost)}
                    </span>
                    <input
                      type="checkbox"
                      checked={summary.montajeApplied}
                      onChange={(e) => toggleMontaje(e.target.checked)}
                      className="h-5 w-5 rounded border-border-strong accent-action cursor-pointer"
                    />
                  </span>
                </label>

                <label
                  className={`flex min-h-11 items-start justify-between gap-3 ${
                    summary.montajeApplied
                      ? "cursor-pointer"
                      : "opacity-60 cursor-not-allowed"
                  }`}
                >
                  <span className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-action shrink-0 mt-0.5" />
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        Incluir garantía extendida (5%)
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {summary.montajeApplied
                          ? "Suma el 5% sobre el importe del kit con montaje"
                          : "Habilitada únicamente al seleccionar el montaje"}
                      </span>
                    </span>
                  </span>

                  <span className="flex items-center gap-2.5 shrink-0 pt-0.5">
                    <span className="text-xs font-bold text-ink tabular-nums">
                      +{formatCurrency(garantiaPreviewCost)}
                    </span>
                    <input
                      type="checkbox"
                      disabled={!summary.montajeApplied}
                      checked={summary.garantiaApplied}
                      onChange={(e) => toggleGarantia(e.target.checked)}
                      className="h-5 w-5 rounded border-border-strong accent-action disabled:cursor-not-allowed cursor-pointer"
                    />
                  </span>
                </label>
              </div>
            ) : null
          ) : (
            <div className="border-t border-border pt-3">
              <p className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3 py-2 text-xs text-ink-muted leading-relaxed">
                Agrega al menos <strong>un panel</strong>,{" "}
                <strong>un inversor</strong> y <strong>una batería</strong> para
                que tu pedido sea un <strong>Kit solar</strong> con descuento,
                opción de montaje y garantía.
              </p>
            </div>
          )}

          {summary.isKit && summary.discount > 0 ? (
            <div
              className="rounded-[var(--radius-control)] bg-success-bg px-3 py-2 text-xs text-success-fg tabular-nums flex items-start gap-2"
              role="status"
            >
              <Tag className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Ahorras <strong>{formatCurrency(summary.discount)}</strong>
                {summary.discountPercentage > 0 ? (
                  <>
                    {" "}(
                    <strong>
                      {formatPercentage(summary.discountPercentage)}
                    </strong>
                    )
                  </>
                ) : null}{" "}
                sobre el importe con precios minoristas por armar un Kit Solar.
              </span>
            </div>
          ) : null}

          <dl className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex items-center justify-between text-ink-muted">
              <dt>
                {summary.isKit && summary.discount > 0
                  ? "Subtotal precios minoristas"
                  : "Subtotal equipos"}
              </dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatCurrency(summary.subtotal)}
              </dd>
            </div>
            {summary.isKit && summary.discount > 0 ? (
              <div className="flex items-center justify-between text-success-fg">
                <dt className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Tag className="h-3.5 w-3.5" />
                  <span>
                    {formatLabelWithPercentage(
                      "Ahorro Kit Solar",
                      summary.discountPercentage,
                    )}
                  </span>
                </dt>
                <dd className="font-semibold tabular-nums">
                  -{formatCurrency(summary.discount)}
                </dd>
              </div>
            ) : null}
            {summary.montajeApplied ? (
              <div className="flex items-center justify-between text-ink-muted">
                <dt className="tabular-nums">
                  Montaje técnico ({summary.panelCount}{" "}
                  {summary.panelCount === 1 ? "panel" : "paneles"})
                </dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatCurrency(summary.montajeCost)}
                </dd>
              </div>
            ) : null}
            {summary.garantiaApplied ? (
              <div className="flex items-center justify-between text-ink-muted">
                <dt>Garantía extendida (5%)</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatCurrency(summary.garantiaCost)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-ink">
              <dt>Total estimado</dt>
              <dd className="text-lg tabular-nums">
                {formatCurrency(summary.total)}
              </dd>
            </div>
          </dl>
        </>
      ) : null}

      <CheckoutSection
        items={items}
        montaje={summary.montajeApplied}
        garantia={summary.garantiaApplied}
        kitPricing={kitPricing}
        summary={summary}
        isOnline={isOnline}
        enqueueOrder={enqueueOrder}
        onOrderConfirmed={onOrderConfirmed}
      />
    </section>
  );
}
