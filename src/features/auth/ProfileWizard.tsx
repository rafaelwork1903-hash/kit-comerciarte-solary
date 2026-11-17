import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import { useCompleteProfile, type UserProfile } from "@/lib/data";

type WizardStep = 0 | 1 | 2;

export function ProfileWizard({
  user,
  onCompleted,
  title = "Completa tus datos de contacto",
  embedded = false,
}: {
  user: UserProfile;
  onCompleted?: () => void;
  title?: string;
  embedded?: boolean;
}) {
  const completeProfile = useCompleteProfile();
  const [step, setStep] = useState<WizardStep>(0);
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [ci, setCi] = useState(user.ci ?? "");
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
    setError(null);
    return true;
  }

  async function handleNextOrSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validateCurrentStep()) {
      return;
    }

    if (step < 2) {
      setStep((prev) => (prev + 1) as WizardStep);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await completeProfile({
        name: name.trim(),
        phone: phone.trim(),
        ci: ci.trim(),
      });
      onCompleted?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos guardar tus datos. Intenta nuevamente.",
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
          Paso {step + 1} de 3
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((index) => (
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
          hint="Prellenado desde Google"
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
          hint="Para la boleta del pedido"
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
        ) : (
          <span />
        )}

        <Button
          type="submit"
          variant={step === 2 ? "confirm" : "primary"}
          size="md"
          isLoading={isSaving}
        >
          {step < 2 ? (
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
