import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Send,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui";
import { AuthSection } from "@/features/auth/AuthSection";
import { ProfileWizard } from "@/features/auth/ProfileWizard";
import type { EnqueueOrderDraft } from "@/hooks/useOfflineQueue";
import {
  buildVoltageConflictMessage,
  findVoltageConflicts,
  isUserProfileComplete,
  useAuthStatus,
  useCreateOrder,
  useCurrentUser,
  type OrderId,
} from "@/lib/data";
import {
  createClientOrderId,
  extractConvexErrorMessage,
  isNetworkError,
} from "@/lib/errors";
import {
  formatCurrency,
  formatLabelWithPercentage,
  HOUSE_VOLTAGE_LABELS,
} from "@/lib/format";
import {
  calculateKitSummary,
  useKitStore,
  type KitItem,
  type KitSummary,
} from "@/stores/kitStore";

type SubmittedReceipt = {
  kind: "online" | "offline";
  orderId?: OrderId;
  total: number;
  itemCount: number;
  discount: number;
  discountPercentage: number;
};

export function CheckoutSection({
  items,
  montaje,
  garantia,
  summary: providedSummary,
  isOnline,
  enqueueOrder,
  onOrderConfirmed,
}: {
  items: KitItem[];
  montaje: boolean;
  garantia: boolean;
  summary?: KitSummary;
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

  const summary =
    providedSummary ?? calculateKitSummary(items, montaje, garantia);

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
            <p className="text-ink text-xs leading-relaxed tabular-nums">
              {receipt.kind === "online"
                ? `Registramos tu pedido de ${receipt.itemCount} unidades por ${formatCurrency(receipt.total)}. Acércate al mostrador o espera nuestro aviso.`
                : `Guardamos tu pedido (${formatCurrency(receipt.total)}) en este dispositivo. Se enviará automáticamente apenas vuelva Internet.`}
            </p>
            {receipt.discount > 0 ? (
              <p
                className={`text-xs font-semibold tabular-nums ${
                  receipt.kind === "online"
                    ? "text-success-fg"
                    : "text-warning-fg"
                }`}
              >
                {formatLabelWithPercentage(
                  "Ahorro Kit Solar",
                  receipt.discountPercentage,
                )}
                : -{formatCurrency(receipt.discount)} respecto al precio minorista.
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {receipt.kind === "online" && receipt.orderId ? (
            <Link
              to={`/pedidos/${receipt.orderId}`}
              state={{ from: "/pedidos" }}
              onClick={onOrderConfirmed}
              className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-action px-3.5 py-2 text-xs font-semibold text-white hover:bg-action-hover transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Ver factura / PDF</span>
            </Link>
          ) : null}
          <Link
            to="/pedidos"
            onClick={onOrderConfirmed}
            className="inline-flex min-h-11 sm:min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-surface px-3.5 py-2 text-xs font-semibold text-ink border border-border-strong hover:bg-surface-muted transition-colors"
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
        {isOnline ? (
          <AuthSection
            title="Inicia sesión para confirmar"
            description="Accede con Google o tu correo y contraseña para asociar tus datos de contacto y enviar el pedido."
          />
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-warning-fg">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Esperando conexión para iniciar sesión</span>
          </div>
        )}
      </div>
    );
  }

  if (!isUserProfileComplete(user)) {
    return (
      <ProfileWizard
        user={user}
        embedded
        title="Tus datos y voltaje de vivienda"
      />
    );
  }

  const voltageConflicts = findVoltageConflicts(
    items.map((entry) => ({
      name: entry.product.name,
      type: entry.product.type,
      inputVoltage: entry.product.inputVoltage,
      outputVoltage: entry.product.outputVoltage,
    })),
    user.houseVoltage,
  );
  const hasVoltageConflict = voltageConflicts.length > 0;
  const voltageConflictMessage = hasVoltageConflict
    ? buildVoltageConflictMessage(voltageConflicts)
    : null;

  async function handleConfirmOrder() {
    if (items.length === 0 || hasVoltageConflict) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    const clientOrderId = createClientOrderId();
    const orderItems = items.map((entry) => ({
      productId: entry.product._id,
      qty: entry.qty,
    }));

    const offlineDraft: EnqueueOrderDraft = {
      items: orderItems,
      montaje: summary.montajeApplied,
      garantia: summary.garantiaApplied,
      clientOrderId,
      itemsSummary: items.map((entry) => ({
        productId: entry.product._id,
        name: entry.product.name,
        qty: entry.qty,
        unitPrice: entry.product.price,
        wattage: entry.product.wattage,
        type: entry.product.type,
      })),
      isKit: summary.isKit,
      subtotal: summary.subtotal,
      discount: summary.discount,
      discountPercentage: summary.discountPercentage,
      montajeCost: summary.montajeCost,
      garantiaCost: summary.garantiaCost,
      total: summary.total,
    };

    const buildReceipt = (
      kind: SubmittedReceipt["kind"],
      orderId?: OrderId,
    ): SubmittedReceipt => ({
      kind,
      orderId,
      total: summary.total,
      itemCount: summary.itemCount,
      discount: summary.isKit ? summary.discount : 0,
      discountPercentage: summary.isKit ? summary.discountPercentage : 0,
    });

    try {
      if (!isOnline) {
        await enqueueOrder(offlineDraft);
        clearKit();
        setReceipt(buildReceipt("offline"));
        return;
      }

      const createdOrder = await createOrder({
        items: orderItems,
        montaje: summary.montajeApplied,
        garantia: summary.garantiaApplied,
        clientOrderId,
      });
      clearKit();
      setReceipt(buildReceipt("online", createdOrder?._id));
    } catch (error) {
      if (isNetworkError(error)) {
        await enqueueOrder(offlineDraft);
        clearKit();
        setReceipt(buildReceipt("offline"));
      } else {
        setErrorMessage(
          extractConvexErrorMessage(
            error,
            "No pudimos confirmar tu pedido. Verifica el stock e intenta de nuevo.",
          ),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="border-t border-border pt-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2 text-xs">
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-ink truncate">{user.name}</p>
          <p className="text-ink-muted truncate tabular-nums">
            Tel: {user.phone} · CI: {user.ci}
          </p>
          <p className="text-ink-muted truncate">
            {user.address} ·{" "}
            {user.houseVoltage ? HOUSE_VOLTAGE_LABELS[user.houseVoltage] : ""}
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

      {voltageConflictMessage ? (
        <div
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-error-fg/40 bg-error-bg p-3 text-xs font-medium text-error-fg leading-relaxed"
          role="alert"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Inversor incompatible con tu vivienda</p>
            <p>{voltageConflictMessage}</p>
          </div>
        </div>
      ) : null}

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
        disabled={hasVoltageConflict}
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
            : hasVoltageConflict
              ? "Inversor 220 V incompatible con 110 V"
              : isOnline
                ? `Confirmar pedido · ${formatCurrency(summary.total)}`
                : `Guardar pedido sin conexión · ${formatCurrency(summary.total)}`}
        </span>
      </Button>
    </div>
  );
}
