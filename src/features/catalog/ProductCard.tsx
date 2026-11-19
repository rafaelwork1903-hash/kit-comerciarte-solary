import { useState } from "react";
import { ChevronDown, ChevronUp, Minus, Plus, Zap } from "lucide-react";
import { Badge, Button, ProductThumbnail } from "@/components/ui";
import type { Product } from "@/lib/data";
import {
  formatCompactWattage,
  formatCurrency,
  getProductTypeSingular,
  INVERTER_VOLTAGE_LABELS,
} from "@/lib/format";

export function ProductCard({
  product,
  qtyInKit,
  onAdd,
  onSetQuantity,
}: {
  product: Product;
  qtyInKit: number;
  onAdd: (product: Product) => void;
  onSetQuantity: (qty: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);

  const hasPhotos = product.photos.length > 0;
  const activePhoto = product.photos[selectedPhotoIdx] ?? product.photos[0];

  function renderStockBadge() {
    if (product.stock <= 0) {
      return <Badge tone="error">Agotado</Badge>;
    }
    if (product.stock <= 5) {
      return (
        <Badge tone="warning">
          <span className="tabular-nums">Últimas {product.stock}</span>
        </Badge>
      );
    }
    return (
      <Badge tone="success">
        <span className="tabular-nums">{product.stock} disp.</span>
      </Badge>
    );
  }

  return (
    <article className="rounded-[var(--radius-card)] border border-border bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong space-y-2.5">
      <div className="flex items-start gap-3">
        {hasPhotos ? (
          <div className="shrink-0 space-y-1.5">
            <ProductThumbnail
              src={activePhoto}
              alt={product.name}
              type={product.type}
              size="md"
            />
            {product.photos.length > 1 ? (
              <div className="flex items-center justify-center">
                {product.photos.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedPhotoIdx(idx)}
                    aria-label={`Ver foto ${idx + 1} de ${product.name}`}
                    className="flex min-h-11 min-w-8 items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full transition-colors ${
                        idx === selectedPhotoIdx
                          ? "bg-action"
                          : "bg-border-strong"
                      }`}
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <ProductThumbnail
            alt={product.name}
            type={product.type}
            size="xs"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-bold text-ink leading-snug">
              {product.name}
            </h2>
            {renderStockBadge()}
          </div>

          <p className="text-xs font-medium text-ink-muted">
            {product.brand} · {getProductTypeSingular(product.type)}
          </p>

          <div className="flex items-end justify-between gap-3 pt-1">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {product.wattage > 0 ? (
                  <Badge
                    tone="info"
                    icon={<Zap className="h-3 w-3" strokeWidth={2.2} />}
                  >
                    <span className="tabular-nums">
                      {formatCompactWattage(product.wattage)}
                    </span>
                  </Badge>
                ) : (
                  <Badge tone="neutral">
                    {getProductTypeSingular(product.type)}
                  </Badge>
                )}
                {product.type === "inversor" &&
                (product.inputVoltage || product.outputVoltage) ? (
                  <Badge tone="neutral">
                    <span className="tabular-nums">
                      {product.inputVoltage === product.outputVoltage &&
                      product.inputVoltage
                        ? INVERTER_VOLTAGE_LABELS[product.inputVoltage]
                        : `Carga ${product.inputVoltage ? INVERTER_VOLTAGE_LABELS[product.inputVoltage] : "—"} · Salida ${product.outputVoltage ? INVERTER_VOLTAGE_LABELS[product.outputVoltage] : "—"}`}
                    </span>
                  </Badge>
                ) : null}
              </div>
              <div className="text-lg font-bold text-ink tabular-nums leading-tight">
                {formatCurrency(product.price)}
              </div>
            </div>

            <div className="shrink-0">
              {qtyInKit > 0 ? (
                <div className="inline-flex items-center rounded-[var(--radius-control)] border border-action bg-surface-subtle">
                  <button
                    type="button"
                    onClick={() => onSetQuantity(qtyInKit - 1)}
                    aria-label={`Restar uno de ${product.name}`}
                    className="flex h-11 w-11 items-center justify-center text-action hover:bg-info-bg rounded-l-[var(--radius-control)] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span
                    className="min-w-7 text-center text-sm font-bold text-ink tabular-nums"
                    aria-label={`${qtyInKit} unidades en kit`}
                  >
                    {qtyInKit}
                  </span>
                  <button
                    type="button"
                    disabled={qtyInKit >= product.stock}
                    onClick={() => onSetQuantity(qtyInKit + 1)}
                    aria-label={`Sumar uno de ${product.name}`}
                    className="flex h-11 w-11 items-center justify-center text-action hover:bg-info-bg disabled:opacity-40 rounded-r-[var(--radius-control)] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Button
                  variant={product.stock > 0 ? "primary" : "secondary"}
                  size="md"
                  disabled={product.stock <= 0}
                  onClick={() => onAdd(product)}
                >
                  {product.stock > 0 ? (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Agregar</span>
                    </>
                  ) : (
                    <span>Sin stock</span>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {product.description ? (
        <div className="border-t border-border/70 pt-1">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-action hover:underline cursor-pointer"
          >
            <span>
              {expanded ? "Ocultar especificaciones" : "Ver especificaciones"}
            </span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {expanded ? (
            <p className="pb-1 text-xs text-ink-muted leading-relaxed">
              {product.description}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
