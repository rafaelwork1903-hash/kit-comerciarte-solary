import { useState, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import { usePasswordAuth } from "@/lib/data";

export function PasswordAuthForm({
  defaultMode = "signin",
  onSuccess,
}: {
  defaultMode?: "signin" | "signup";
  onSuccess?: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">(defaultMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { signInWithPassword, signUpWithPassword } = usePasswordAuth();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMessage("Por favor ingresa tu correo y contraseña.");
      return;
    }

    if (mode === "signup" && name.trim().length < 2) {
      setErrorMessage("Por favor ingresa tu nombre completo (mínimo 2 letras).");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "signup") {
        await signUpWithPassword({
          name: name.trim(),
          email: trimmedEmail,
          password,
        });
      } else {
        await signInWithPassword({
          email: trimmedEmail,
          password,
        });
      }
      onSuccess?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message.replace(/^\[.*?\]\s*/, "")
          : "Ocurrió un error al procesar tu solicitud.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex rounded-[var(--radius-control)] border border-border bg-surface-muted p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setErrorMessage(null);
          }}
          className={`flex-1 min-h-9 rounded-[var(--radius-control)] py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            mode === "signin"
              ? "bg-surface text-ink shadow-[var(--shadow-card)]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setErrorMessage(null);
          }}
          className={`flex-1 min-h-9 rounded-[var(--radius-control)] py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            mode === "signup"
              ? "bg-surface text-ink shadow-[var(--shadow-card)]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Crear cuenta
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "signup" ? (
          <FieldLabel htmlFor="auth-name" label="Nombre completo">
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-subtle">
                <User className="h-4 w-4" />
              </span>
              <Input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Rafael Gómez"
                autoComplete="name"
                required
                disabled={isLoading}
                className="pl-10"
              />
            </div>
          </FieldLabel>
        ) : null}

        <FieldLabel htmlFor="auth-email" label="Correo electrónico">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-subtle">
              <Mail className="h-4 w-4" />
            </span>
            <Input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              autoComplete="email"
              required
              disabled={isLoading}
              className="pl-10"
            />
          </div>
        </FieldLabel>

        <FieldLabel htmlFor="auth-password" label="Contraseña">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-subtle">
              <Lock className="h-4 w-4" />
            </span>
            <Input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              disabled={isLoading}
              className="pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
              className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center text-ink-subtle hover:text-ink cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </FieldLabel>

        {errorMessage ? (
          <div
            className="flex items-start gap-2 rounded-[var(--radius-control)] border border-error-fg/30 bg-error-bg p-3 text-xs font-medium text-error-fg"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isLoading}
        >
          {mode === "signin" ? "Ingresar a mi cuenta" : "Crear mi cuenta"}
        </Button>
      </form>
    </div>
  );
}
