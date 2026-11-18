import { useState, type FormEvent } from "react";
import { CheckCircle2, Save, Wrench } from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import {
  calculateMontajeCost,
  useMontajeSetting,
  useUpdateMontajeSetting,
  type MontajeMode,
} from "@/lib/data";
import { formatCurrency } from "@/lib/format";

function MontajeFormInner({
  initialMode,
  initialValue,
}: {
  initialMode: MontajeMode;
  initialValue: number;
}) {
  const updateMontaje = useUpdateMontajeSetting();
  const [mode, setMode] = useState<MontajeMode>(initialMode);
  const [valueInput, setValueInput] = useState(String(initialValue));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const numericValue = Number(valueInput);
  const sampleSubtotal = 1000;
  const previewCost =
    Number.isFinite(numericValue) && numericValue >= 0
      ? calculateMontajeCost(sampleSubtotal, true, {
          mode,
          value: numericValue,
        })
      : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSavedBanner(false);

    if (!Number.isFinite(numericValue) || numericValue < 0) {
      setError("El monto de montaje debe ser mayor o igual a 0.");
      return;
    }
    if (mode === "porcentaje" && numericValue > 100) {
      setError("El porcentaje de montaje no puede superar 100%.");
      return;
    }

    setIsSaving(true);
    try {
      await updateMontaje({ mode, value: numericValue });
      setSavedBanner(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos actualizar la tarifa de montaje.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-info-bg text-info-fg">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink">
            Configuración de montaje técnico
          </h2>
          <p className="text-sm text-ink-muted">
            Define cómo se calcula el costo adicional cuando un cliente selecciona instalación al armar su kit.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            id: "fijo" as const,
            title: "Monto fijo ($)",
            desc: "Suma una tarifa plana sin importar el valor del kit.",
          },
          {
            id: "porcentaje" as const,
            title: "Porcentaje (%)",
            desc: "Calcula un porcentaje proporcional al subtotal de equipos.",
          },
        ].map((option) => {
          const active = mode === option.id;
          return (
            <label
              key={option.id}
              className={`rounded-[var(--radius-control)] border p-3.5 cursor-pointer transition-colors ${
                active
                  ? "border-action bg-surface-subtle"
                  : "border-border bg-surface hover:bg-surface-muted"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold text-sm text-ink">
                <input
                  type="radio"
                  name="montaje-mode"
                  value={option.id}
                  checked={active}
                  onChange={() => {
                    setMode(option.id);
                    setSavedBanner(false);
                  }}
                  className="accent-action"
                />
                <span>{option.title}</span>
              </span>
              <span className="mt-1 block text-xs text-ink-muted">
                {option.desc}
              </span>
            </label>
          );
        })}
      </div>

      <FieldLabel
        htmlFor="montaje-value"
        label={mode === "fijo" ? "Tarifa fija en USD ($)" : "Porcentaje (%)"}
        error={error}
      >
        <Input
          id="montaje-value"
          type="number"
          min="0"
          max={mode === "porcentaje" ? "100" : undefined}
          step="0.01"
          required
          value={valueInput}
          onChange={(e) => {
            setValueInput(e.target.value);
            setSavedBanner(false);
          }}
        />
      </FieldLabel>

      <div className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-2.5 text-xs text-ink-muted">
        Ejemplo sobre un kit de {formatCurrency(sampleSubtotal)}: el montaje sumaría{" "}
        <strong className="text-ink tabular-nums">
          +{formatCurrency(previewCost)}
        </strong>{" "}
        (total{" "}
        <strong className="text-ink tabular-nums">
          {formatCurrency(sampleSubtotal + previewCost)}
        </strong>
        ).
      </div>

      {savedBanner ? (
        <p
          className="flex items-center gap-2 rounded-[var(--radius-control)] bg-success-bg px-3 py-2 text-xs font-semibold text-success-fg"
          role="status"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Tarifa de montaje actualizada en tiempo real.</span>
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" variant="confirm" isLoading={isSaving}>
          <Save className="h-4 w-4" />
          <span>{isSaving ? "Guardando..." : "Guardar tarifa"}</span>
        </Button>
      </div>
    </form>
  );
}

export function AdminMontajeTab() {
  const { setting, isLoading } = useMontajeSetting();

  if (isLoading || !setting) {
    return (
      <div className="max-w-xl h-72 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
    );
  }

  return (
    <MontajeFormInner
      key={`${setting.mode}-${setting.value}`}
      initialMode={setting.mode}
      initialValue={setting.value}
    />
  );
}
