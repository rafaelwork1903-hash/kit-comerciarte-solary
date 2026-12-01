import { useEffect, useState } from "react";
import { ChevronUp, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import type { KitAccessoryRule, Product } from "@/lib/data";
import { formatCurrency, formatLabelWithPercentage } from "@/lib/format";
import {
  calculateKitSummary,
  resolveEffectiveAccessoryRules,
  useKitStore,
} from "@/stores/kitStore";
import { KitSummaryPanel } from "./KitSummaryPanel";

export function KitMobileDock({
  isOnline,
  enqueueOrder,
  accessoryRules = [],
  catalogProducts = [],
}: {
  isOnline: boolean;
  enqueueOrder: (draft: EnqueueOrderDraft) => Promise<unknown>;
  accessoryRules?: KitAccessoryRule[];
  catalogProducts?: Product[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const items = useKitStore((state) => state.items);
  const accessoriesSelected = useKitStore((state) => state.accessoriesSelected);
  const montaje = useKitStore((state) => state.montaje);
  const garantia = useKitStore((state) => state.garantia);
  const { effectiveRules } = resolveEffectiveAccessoryRules(
    accessoryRules,
    catalogProducts,
    items,
  );
  const summary = calculateKitSummary(
    items,
    montaje,
    garantia,
    effectiveRules,
    accessoriesSelected,
  );

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 py-3 shadow-[var(--shadow-dock)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-muted truncate tabular-nums">
              {summary.itemCount === 0
                ? "Tu kit solar está vacío"
                : `${summary.itemCount} ${summary.itemCount === 1 ? "equipo" : "equipos"}${summary.isKit ? " · Kit solar" : ""}${summary.accessoriesApplied ? " · +Accesorios" : ""}${summary.montajeApplied ? " · +Montaje" : ""}${summary.garantiaApplied ? " · +Garantía" : ""}`}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="text-lg font-bold text-ink tabular-nums leading-tight">
                {formatCurrency(summary.total)}
              </p>
              {summary.isKit && summary.discount > 0 ? (
                <span className="text-xs font-semibold text-success-fg tabular-nums">
                  {formatLabelWithPercentage(
                    `Ahorras ${formatCurrency(summary.discount)}`,
                    summary.discountPercentage,
                  )}
                </span>
              ) : null}
            </div>
          </div>

          <Button
            variant={summary.itemCount > 0 ? "confirm" : "secondary"}
            size="md"
            className="shrink-0 whitespace-nowrap"
            onClick={() => setIsOpen(true)}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>
              {summary.itemCount > 0
                ? `Ver kit (${summary.itemCount})`
                : "Ver kit"}
            </span>
            <ChevronUp className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label="Detalle del kit solar"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div className="max-h-[90dvh] overflow-y-auto rounded-t-[var(--radius-card)] bg-surface p-5 pb-7 shadow-[var(--shadow-dock)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-ink-muted">
                Armado y confirmación
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar panel del kit"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted border border-border text-ink hover:bg-border/50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <KitSummaryPanel
              flat
              isOnline={isOnline}
              enqueueOrder={enqueueOrder}
              accessoryRules={accessoryRules}
              catalogProducts={catalogProducts}
              onOrderConfirmed={() => setIsOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
