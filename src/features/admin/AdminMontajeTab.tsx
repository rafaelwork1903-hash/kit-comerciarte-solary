import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Plus,
  Save,
  ShieldCheck,
  Tag,
  Trash2,
  Wrench,
} from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import {
  calculateOrderTotals,
  useKitPricingSetting,
  useUpdateKitPricingSetting,
  validateKitPricing,
  type KitPricing,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import { formatCurrency, formatPercentage } from "@/lib/format";

type EditableTier = {
  id: string;
  maxPanels: string;
  price: string;
};

function KitPricingFormInner({
  initial,
  savedBanner,
  onDirty,
  onSaved,
}: {
  initial: KitPricing;
  savedBanner: boolean;
  onDirty: () => void;
  onSaved: () => void;
}) {
  const updateKitPricing = useUpdateKitPricingSetting();

  const [tiers, setTiers] = useState<EditableTier[]>(() =>
    (initial.montajeTiers.length > 0
      ? initial.montajeTiers
      : [{ maxPanels: 8, price: 200 }]
    ).map((tier, idx) => ({
      id: `tier-${idx}-${tier.maxPanels}`,
      maxPanels: String(tier.maxPanels),
      price: String(tier.price),
    })),
  );
  const [overflowPriceInput, setOverflowPriceInput] = useState(
    String(initial.montajeOverflowPrice),
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedTiers = tiers.map((tier) => ({
    maxPanels: Number(tier.maxPanels),
    price: Number(tier.price),
  }));
  const parsedOverflow = Number(overflowPriceInput);

  const draftPricing: KitPricing = {
    montajeTiers: parsedTiers.filter(
      (t) =>
        Number.isInteger(t.maxPanels) &&
        t.maxPanels > 0 &&
        Number.isFinite(t.price) &&
        t.price >= 0,
    ),
    montajeOverflowPrice:
      Number.isFinite(parsedOverflow) && parsedOverflow >= 0
        ? parsedOverflow
        : 0,
  };

  const highestTierPanels = draftPricing.montajeTiers.reduce(
    (max, tier) => Math.max(max, tier.maxPanels),
    0,
  );

  const previewTotals = calculateOrderTotals({
    items: [
      {
        type: "panel",
        qty: 6,
        unitPrice: 150,
        wholesalePrice: 135,
        wattage: 550,
      },
      {
        type: "inversor",
        qty: 1,
        unitPrice: 700,
        wholesalePrice: 630,
        wattage: 5000,
      },
      {
        type: "bateria",
        qty: 1,
        unitPrice: 900,
        wholesalePrice: 810,
        wattage: 4800,
      },
    ],
    montaje: true,
    garantia: true,
    pricing: draftPricing,
  });

  function handleAddTier() {
    const nextMax = highestTierPanels > 0 ? highestTierPanels + 4 : 8;
    setTiers((prev) => [
      ...prev,
      {
        id: `tier-${Date.now()}-${prev.length}`,
        maxPanels: String(nextMax),
        price: "250",
      },
    ]);
    onDirty();
  }

  function handleRemoveTier(id: string) {
    setTiers((prev) => prev.filter((item) => item.id !== id));
    onDirty();
  }

  function handleTierChange(
    id: string,
    field: "maxPanels" | "price",
    value: string,
  ) {
    setTiers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
    onDirty();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    onDirty();

    if (
      tiers.some(
        (t) => t.maxPanels.trim().length === 0 || t.price.trim().length === 0,
      )
    ) {
      setError("Completa la cantidad de paneles y el precio en todos los rangos.");
      return;
    }
    if (overflowPriceInput.trim().length === 0) {
      setError("Ingresa el precio de montaje para kits que superen el último rango.");
      return;
    }

    const candidate: KitPricing = {
      montajeTiers: parsedTiers,
      montajeOverflowPrice: parsedOverflow,
    };

    const validationError = validateKitPricing(candidate);
    if (validationError !== null) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await updateKitPricing(candidate);
      onSaved();
    } catch (err) {
      setError(
        extractConvexErrorMessage(
          err,
          "No pudimos guardar la configuración de montaje.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-6"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-info-bg text-info-fg">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink">
            Tarifas de montaje y reglas de Kit Solar
          </h2>
          <p className="text-sm text-ink-muted">
            Un pedido se considera <strong>Kit solar</strong> cuando incluye al menos un panel, un inversor y una batería. Aquí defines el precio del montaje según la cantidad de paneles; el ahorro del kit se calcula automáticamente desde los precios mayoristas del inventario.
          </p>
        </div>
      </div>

      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">
              1. Tarifas de montaje según cantidad de paneles
            </h3>
            <p className="text-xs text-ink-muted">
              Define cuánto cuesta el montaje hasta cierta cantidad de paneles (ej. hasta 8 paneles = $200) y el precio cuando supera ese número.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddTier}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar rango</span>
          </Button>
        </div>

        <div className="space-y-2.5">
          {tiers.map((tier, index) => (
            <div
              key={tier.id}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] items-end gap-2.5 rounded-[var(--radius-control)] border border-border bg-surface-muted p-3"
            >
              <FieldLabel
                htmlFor={`tier-panels-${tier.id}`}
                label={`Rango ${index + 1}: Hasta cuántos paneles`}
              >
                <Input
                  id={`tier-panels-${tier.id}`}
                  type="number"
                  min="1"
                  step="1"
                  required
                  className="tabular-nums"
                  value={tier.maxPanels}
                  onChange={(e) =>
                    handleTierChange(tier.id, "maxPanels", e.target.value)
                  }
                />
              </FieldLabel>

              <FieldLabel
                htmlFor={`tier-price-${tier.id}`}
                label="Precio de montaje ($)"
              >
                <Input
                  id={`tier-price-${tier.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className="tabular-nums"
                  value={tier.price}
                  onChange={(e) =>
                    handleTierChange(tier.id, "price", e.target.value)
                  }
                />
              </FieldLabel>

              {tiers.length > 1 ? (
                <Button
                  type="button"
                  variant="dangerOutline"
                  size="sm"
                  onClick={() => handleRemoveTier(tier.id)}
                  aria-label={`Eliminar rango ${index + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <span className="hidden sm:block w-9" />
              )}
            </div>
          ))}

          <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted p-3">
            <FieldLabel
              htmlFor="montaje-overflow-price"
              label={
                highestTierPanels > 0
                  ? `Precio de montaje para más de ${highestTierPanels} paneles ($)`
                  : "Precio base de montaje ($)"
              }
              hint="Se aplica cuando el kit supera el último rango configurado arriba"
            >
              <Input
                id="montaje-overflow-price"
                type="number"
                min="0"
                step="0.01"
                required
                className="tabular-nums"
                value={overflowPriceInput}
                onChange={(e) => {
                  setOverflowPriceInput(e.target.value);
                  onDirty();
                }}
              />
            </FieldLabel>
          </div>
        </div>
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Tag className="h-4 w-4 text-action" />
          <h3>2. Descuento automático por precios mayoristas</h3>
        </div>
        <p className="text-xs text-ink-muted leading-relaxed">
          Cuando el cliente arma un <strong>Kit solar</strong> (al menos un panel, un inversor y una batería), el sistema aplica automáticamente el <strong>precio mayorista</strong> definido en cada artículo del inventario y muestra al cliente el monto neto y porcentaje ahorrado frente al precio minorista.
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <ShieldCheck className="h-4 w-4 text-action" />
          <h3>3. Garantía extendida del Kit Solar (5%)</h3>
        </div>
        <p className="text-xs text-ink-muted leading-relaxed">
          La garantía es seleccionable únicamente en pedidos considerados <strong>Kit solar</strong> cuando el cliente también incluye el montaje técnico. Suma automáticamente un <strong>5%</strong> al importe del kit con montaje.
        </p>
      </section>

      <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-3 text-xs text-ink-muted space-y-1">
        <p className="font-semibold text-ink">
          Simulación sobre un Kit Solar de ejemplo (6 paneles + inversor + batería = {formatCurrency(previewTotals.subtotal)} minorista):
        </p>
        <p className="tabular-nums">
          Ahorro mayorista ({formatPercentage(previewTotals.discountPercentage)}):{" "}
          <strong className="text-success-fg">-{formatCurrency(previewTotals.discount)}</strong> · Montaje (6 paneles):{" "}
          <strong className="text-ink">+{formatCurrency(previewTotals.montajeCost)}</strong> · Garantía (5%):{" "}
          <strong className="text-ink">+{formatCurrency(previewTotals.garantiaCost)}</strong> → Total final:{" "}
          <strong className="text-ink">{formatCurrency(previewTotals.total)}</strong>
        </p>
      </div>

      {error ? (
        <p
          className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {savedBanner ? (
        <p
          className="flex items-center gap-2 rounded-[var(--radius-control)] bg-success-bg px-3 py-2 text-xs font-semibold text-success-fg"
          role="status"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Configuración de montaje actualizada en tiempo real.</span>
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" variant="confirm" isLoading={isSaving}>
          <Save className="h-4 w-4" />
          <span>{isSaving ? "Guardando..." : "Guardar configuración"}</span>
        </Button>
      </div>
    </form>
  );
}

export function AdminMontajeTab() {
  const { setting, isLoading } = useKitPricingSetting();
  const [savedBanner, setSavedBanner] = useState(false);

  if (isLoading || !setting) {
    return (
      <div className="max-w-2xl h-80 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
    );
  }

  return (
    <KitPricingFormInner
      key={JSON.stringify(setting)}
      initial={setting}
      savedBanner={savedBanner}
      onDirty={() => setSavedBanner(false)}
      onSaved={() => setSavedBanner(true)}
    />
  );
}
