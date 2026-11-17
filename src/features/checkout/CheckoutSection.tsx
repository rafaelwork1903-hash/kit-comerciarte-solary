import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Send,
  WifiOff,
} from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { ProfileWizard } from "@/features/auth/ProfileWizard";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import {
  useAuthStatus,
  useCreateOrder,
  useCurrentUser,
  type MontajeConfig,
} from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import {
  calculateKitSummary,
  useKitStore,
  type KitItem,
} from "@/stores/kitStore";

function createOrderIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isLikelyNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("network") ||
      msg.includes("failed to fetch") ||
      msg.includes("offline")
    );
  }
  return false;
}

function getConvexErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    (error as { data?: unknown }).data !== null &&
    typeof (error as { data?: { message?: unknown } }).data === "object" &&
    (error as { data?: { message?: unknown } }).data?.message
  ) {
    return String((error as { data: { message: unknown } }).data.message);
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return "No pudimos confirmar tu pedido. Verifica el stock e intenta de nuevo.";
}

type SubmittedReceipt =
  | {
      kind: "online";
      total: number;
      itemCount: number;
    }
  | {
      kind: "offline";
      total: number;
      itemCount: number;
    };

export function CheckoutSection({
  items,
  montaje,
  montajeSetting,
  isOnline,
  enqueueOrder,
  onOrderConfirmed,
}: {
  items: KitItem[];
  montaje: boolean;
  montajeSetting: MontajeConfig | null;
  isOnline: boolean;
  enqueueOrder: (draft: EnqueueOrderDraft) => Promise<unknown>;
  onOrderConfirmed?: () => void;
}) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStatus();
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const createOrder = useCreateOrder();
  const clearKit = useKitStore((state) => state.clearKit);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  const summary = calculateKitSummary(items, montaje, montajeSetting);

  if (receipt) {
    return (
      <div
        className={`rounded-[var(--radius-control)] border p-4 space-y-3 ${
          receipt.kind === "online"
            ? "border-success-fg/30 bg-success-bg"
            : "border-warning-fg/30 bg-warning-bg"
        }`}
        role="status"
      >
        <div className="flex items-start gap-2.5">
          {receipt.kind === "online" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success-fg mt-0.5" />
          ) : (
            <Clock className="h-5 w-5 shrink-0 text-warning-fg mt-0.5" />
          )}
          <div className="space-y-1 text-sm">
            <p
              className={`font-bold ${
                receipt.kind === "online" ? "text-success-fg" : "text-warning-fg"
              }`}
            >
              {receipt.kind === "online"
                ? "Pedido recibido en tienda"
                : "Pedido guardado en cola sin conexión"}
            </p>
            <p className="text-ink text-xs leading-relaxed">
              {receipt.kind === "online"
                ? `Registramos tu kit de ${receipt.itemCount} unidades por ${formatCurrency(receipt.total)}. Acércate al mostrador o espera nuestro aviso.`
                : `Guardamos tu kit (${formatCurrency(receipt.total)}) en este dispositivo. Se enviará automáticamente apenas vuelva Internet.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/pedidos"
            onClick={onOrderConfirmed}
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-surface px-3.5 py-2 text-xs font-semibold text-ink border border-border-strong hover:bg-surface-muted"
          >
            Ver mis pedidos
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReceipt(null)}
          >
            Seguir armando
          </Button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  if (isAuthLoading || (isAuthenticated && isUserLoading && isOnline)) {
    return (
      <div className="h-14 animate-pulse rounded-[var(--radius-control)] bg-surface-muted border border-border" />
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="border-t border-border pt-3.5 space-y-3">
        <p className="text-xs font-medium text-ink-muted leading-relaxed">
          {isOnline
            ? "Inicia sesión con Google para asociar tus datos de contacto y confirmar este pedido."
            : "Estás sin conexión. Tu kit queda guardado aquí; conéctate para iniciar sesión con Google y confirmar."}
        </p>
        {isOnline ? (
          <GoogleSignInButton label="Continuar con Google" fullWidth />
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-warning-fg">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Esperando conexión para iniciar sesión</span>
          </div>
        )}
      </div>
    );
  }

  if (!user.profileCompleted) {
    return (
      <ProfileWizard
        user={user}
        embedded
        title="Tus datos para retirar el kit"
      />
    );
  }

  async function handleConfirmOrder() {
    if (items.length === 0) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    const clientOrderId = createOrderIdempotencyKey();
    const orderItems = items.map((entry) => ({
      productId: entry.product._id,
      qty: entry.qty,
    }));

    const offlineDraft: EnqueueOrderDraft = {
      items: orderItems,
      montaje,
      clientOrderId,
      itemsSummary: items.map((entry) => ({
        productId: entry.product._id,
        name: entry.product.name,
        qty: entry.qty,
        unitPrice: entry.product.price,
        wattage: entry.product.wattage,
      })),
      subtotal: summary.subtotal,
      montajeCost: summary.montajeCost,
      total: summary.total,
      totalWattage: summary.totalWattage,
    };

    try {
      if (!isOnline) {
        await enqueueOrder(offlineDraft);
        clearKit();
        setReceipt({
          kind: "offline",
          total: summary.total,
          itemCount: summary.itemCount,
        });
        return;
      }

      await createOrder({
        items: orderItems,
        montaje,
        clientOrderId,
      });
      clearKit();
      setReceipt({
        kind: "online",
        total: summary.total,
        itemCount: summary.itemCount,
      });
    } catch (error) {
      if (isLikelyNetworkError(error)) {
        await enqueueOrder(offlineDraft);
        clearKit();
        setReceipt({
          kind: "offline",
          total: summary.total,
          itemCount: summary.itemCount,
        });
      } else {
        setErrorMessage(getConvexErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="border-t border-border pt-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <p className="font-semibold text-ink truncate">{user.name}</p>
          <p className="text-ink-muted truncate tabular-nums">
            Tel: {user.phone} · CI: {user.ci}
          </p>
        </div>
        <Link
          to="/perfil"
          onClick={onOrderConfirmed}
          className="inline-flex min-h-11 items-center px-2 shrink-0 font-semibold text-action hover:underline"
        >
          Editar
        </Link>
      </div>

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
        variant="confirm"
        size="lg"
        fullWidth
        isLoading={isSubmitting}
        onClick={() => void handleConfirmOrder()}
      >
        {isOnline ? (
          <Send className="h-4 w-4" />
        ) : (
          <Clock className="h-4 w-4" />
        )}
        <span>
          {isSubmitting
            ? "Enviando pedido..."
            : isOnline
              ? `Confirmar pedido · ${formatCurrency(summary.total)}`
              : `Guardar pedido sin conexión · ${formatCurrency(summary.total)}`}
        </span>
      </Button>
    </div>
  );
}
