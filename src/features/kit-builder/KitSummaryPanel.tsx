import { Minus, Plus, Trash2, Wrench, Zap } from "lucide-react";
import { Button } from "@/components/ui";
import { CheckoutSection } from "@/features/checkout/CheckoutSection";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import { calculateMontajeCost, type MontajeConfig } from "@/lib/data";
import { formatCurrency, formatWattage } from "@/lib/format";
import { calculateKitSummary, useKitStore } from "@/stores/kitStore";

export function KitSummaryPanel({
  montajeSetting,
  isOnline,
  enqueueOrder,
  onOrderConfirmed,
  flat = false,
}: {
  montajeSetting: MontajeConfig | null;
  isOnline: boolean;
  enqueueOrder: (draft: EnqueueOrderDraft) => Promise<unknown>;
  onOrderConfirmed?: () => void;
  flat?: boolean;
}) {
  const items = useKitStore((state) => state.items);
  const montaje = useKitStore((state) => state.montaje);
  const setQuantity = useKitStore((state) => state.setQuantity);
  const removeProduct = useKitStore((state) => state.removeProduct);
  const toggleMontaje = useKitStore((state) => state.toggleMontaje);
  const clearKit = useKitStore((state) => state.clearKit);

  const summary = calculateKitSummary(items, montaje, montajeSetting);
  const montajePreviewCost = calculateMontajeCost(
    summary.subtotal,
    true,
    montajeSetting,
  );

  const montajeSubtitle = !montajeSetting
    ? "Tarifa estándar de tienda"
    : montajeSetting.mode === "porcentaje"
      ? `${montajeSetting.value}% sobre subtotal`
      : `Tarifa fija (${formatCurrency(montajeSetting.value)})`;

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
        <div>
          <h2 className="text-lg font-bold text-ink">Tu Kit Solar</h2>
          <p className="text-xs text-ink-muted tabular-nums">
            {summary.itemCount === 0
              ? "Sin equipos agregados"
              : `${summary.itemCount} ${summary.itemCount === 1 ? "equipo" : "equipos"} · ${formatWattage(summary.totalWattage)}`}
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
            Suma paneles, inversores, baterías o accesorios del catálogo para ver el wataje y precio total aquí.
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
                  {formatCurrency(product.price)} c/u
                  {product.wattage > 0
                    ? ` · ${formatWattage(product.wattage * qty)}`
                    : ""}
                </p>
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
          <div className="border-t border-border pt-3">
            <label className="flex min-h-11 items-start justify-between gap-3 cursor-pointer">
              <span className="flex items-start gap-2.5">
                <Wrench className="h-4 w-4 text-action shrink-0 mt-0.5" />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Incluir montaje e instalación
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {montajeSubtitle}
                  </span>
                </span>
              </span>

              <span className="flex items-center gap-2.5 shrink-0 pt-0.5">
                <span className="text-xs font-bold text-ink tabular-nums">
                  +{formatCurrency(montajePreviewCost)}
                </span>
                <input
                  type="checkbox"
                  checked={montaje}
                  onChange={(e) => toggleMontaje(e.target.checked)}
                  className="h-5 w-5 rounded border-border-strong accent-action cursor-pointer"
                />
              </span>
            </label>
          </div>

          <dl className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex items-center justify-between text-ink-muted">
              <dt>Potencia total</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatWattage(summary.totalWattage)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-ink-muted">
              <dt>Subtotal equipos</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatCurrency(summary.subtotal)}
              </dd>
            </div>
            {montaje ? (
              <div className="flex items-center justify-between text-ink-muted">
                <dt>Montaje técnico</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatCurrency(summary.montajeCost)}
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
        montaje={montaje}
        montajeSetting={montajeSetting}
        isOnline={isOnline}
        enqueueOrder={enqueueOrder}
        onOrderConfirmed={onOrderConfirmed}
      />
    </section>
  );
}
