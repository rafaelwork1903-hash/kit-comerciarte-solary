import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Zap } from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import {
  useCompleteProfile,
  type HouseVoltage,
  type UserProfile,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";

type WizardStep = 0 | 1 | 2 | 3;

export function ProfileWizard({
  user,
  onCompleted,
  onCancel,
  title = "Completa tus datos de contacto",
  embedded = false,
}: {
  user: UserProfile;
  onCompleted?: () => void;
  onCancel?: () => void;
  title?: string;
  embedded?: boolean;
}) {
  const completeProfile = useCompleteProfile();
  const hasBasicContact = Boolean(
    user.name?.trim() && user.phone?.trim() && user.ci?.trim(),
  );
  const missingAddressOrVoltage = !user.address?.trim() || !user.houseVoltage;
  const initialStep: WizardStep =
    hasBasicContact && missingAddressOrVoltage ? 3 : 0;

  const [step, setStep] = useState<WizardStep>(initialStep);
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [ci, setCi] = useState(user.ci ?? "");
  const [address, setAddress] = useState(user.address ?? "");
  const [houseVoltage, setHouseVoltage] = useState<HouseVoltage | null>(
    user.houseVoltage ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function validateCurrentStep(): boolean {
    if (step === 0 && name.trim().length < 2) {
      setError("Ingresa tu nombre completo (mínimo 2 caracteres).");
      return false;
    }
    if (step === 1 && phone.trim().length < 6) {
      setError("Ingresa un teléfono válido para coordinar tu pedido.");
      return false;
    }
    if (step === 2 && ci.trim().length < 4) {
      setError("Ingresa tu número de cédula de identidad (mínimo 4 caracteres).");
      return false;
    }
    if (step === 3 && address.trim().length < 5) {
      setError(
        "Ingresa la dirección de tu vivienda (calle, número o referencias).",
      );
      return false;
    }
    if (step === 3 && houseVoltage === null) {
      setError(
        "Selecciona si tu vivienda es solo 110 V o si posee fase de 220 V.",
      );
      return false;
    }
    setError(null);
    return true;
  }

  async function handleNextOrSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validateCurrentStep()) {
      return;
    }

    if (step < 3) {
      setStep((prev) => (prev + 1) as WizardStep);
      return;
    }

    if (houseVoltage === null) {
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await completeProfile({
        name: name.trim(),
        phone: phone.trim(),
        ci: ci.trim(),
        address: address.trim(),
        houseVoltage,
      });
      onCompleted?.();
    } catch (err) {
      setError(
        extractConvexErrorMessage(
          err,
          "No pudimos guardar tus datos. Intenta nuevamente.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleNextOrSubmit}
      className={
        embedded
          ? "border-t border-border pt-4 space-y-4"
          : "rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        <span className="text-xs font-semibold text-ink-muted tabular-nums">
          Paso {step + 1} de 4
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={`h-1.5 rounded-full transition-colors ${
              index <= step ? "bg-action" : "bg-border"
            }`}
          />
        ))}
      </div>

      {step === 0 ? (
        <FieldLabel
          htmlFor="wizard-name"
          label="Nombre y apellido"
          hint="Para identificar tu pedido en tienda"
          error={error}
        >
          <Input
            id="wizard-name"
            type="text"
            autoComplete="name"
            placeholder="Ej. Carlos Méndez"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            autoFocus
          />
        </FieldLabel>
      ) : null}

      {step === 1 ? (
        <FieldLabel
          htmlFor="wizard-phone"
          label="Teléfono o WhatsApp"
          hint="Para avisarte cuando tu kit esté listo"
          error={error}
        >
          <Input
            id="wizard-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Ej. 0981 234 567"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError(null);
            }}
            autoFocus
          />
        </FieldLabel>
      ) : null}

      {step === 2 ? (
        <FieldLabel
          htmlFor="wizard-ci"
          label="Cédula de identidad (CI)"
          hint="Para la boleta y garantía del pedido"
          error={error}
        >
          <Input
            id="wizard-ci"
            type="text"
            placeholder="Ej. 4.215.890"
            value={ci}
            onChange={(e) => {
              setCi(e.target.value);
              if (error) setError(null);
            }}
            autoFocus
          />
        </FieldLabel>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <FieldLabel
            htmlFor="wizard-address"
            label="Dirección de tu vivienda"
            hint="Necesaria para el envío o montaje del sistema"
            error={error}
          >
            <Input
              id="wizard-address"
              type="text"
              autoComplete="street-address"
              placeholder="Ej. Av. Las Palmas #142, entre calle 3 y 4"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError(null);
              }}
              autoFocus
            />
          </FieldLabel>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-action" />
              <span>¿Qué tensión eléctrica tiene tu vivienda?</span>
            </legend>
            <p className="text-xs text-ink-muted">
              Verificaremos que el inversor que elijas sea compatible con la corriente de tu casa.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {[
                {
                  value: "110" as const,
                  title: "Solo 110 V",
                  desc: "Instalación monofásica estándar de 110 V (sin fase 220 V).",
                },
                {
                  value: "220" as const,
                  title: "Posee 220 V",
                  desc: "Cuenta con fase de 220 V (compatible con equipos 110 V y 220 V).",
                },
              ].map((option) => {
                const selected = houseVoltage === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-11 flex-col justify-between rounded-[var(--radius-control)] border p-3 cursor-pointer transition-colors ${
                      selected
                        ? "border-action bg-surface-subtle"
                        : "border-border-strong bg-surface hover:bg-surface-muted"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-ink tabular-nums">
                      <input
                        type="radio"
                        name="wizard-house-voltage"
                        value={option.value}
                        checked={selected}
                        onChange={() => {
                          setHouseVoltage(option.value);
                          if (error) setError(null);
                        }}
                        className="accent-action"
                      />
                      <span>{option.title}</span>
                    </span>
                    <span className="mt-1 text-xs text-ink-muted leading-snug">
                      {option.desc}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 pt-1">
        {step > 0 ? (
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setError(null);
              setStep((prev) => (prev - 1) as WizardStep);
            }}
            disabled={isSaving}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Atrás</span>
          </Button>
        ) : onCancel ? (
          <Button
            variant="ghost"
            size="md"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancelar
          </Button>
        ) : (
          <span />
        )}

        <Button
          type="submit"
          variant={step === 3 ? "confirm" : "primary"}
          size="md"
          isLoading={isSaving}
        >
          {step < 3 ? (
            <>
              <span>Siguiente</span>
              <ArrowRight className="h-4 w-4" />
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>{isSaving ? "Guardando..." : "Guardar datos"}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
