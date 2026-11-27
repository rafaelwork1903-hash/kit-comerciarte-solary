import { useState } from "react";
import {
  Eye,
  EyeOff,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Zap,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import {
  calculateKitItemsNetCost,
  useAllKitAccessoryRules,
  useAllProducts,
  useRemoveKitAccessoryRule,
  useToggleKitAccessoryRuleActive,
  type KitAccessoryRule,
  type KitAccessoryRuleId,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import { formatAccessoryRuleCriteria, formatCurrency } from "@/lib/format";
import {
  AdminKitAccessoryRuleForm,
  RuleItemStatusBadges,
} from "./AdminKitAccessoryRuleForm";

export function AdminKitAccessoriesTab() {
  const { rules, isLoading: isRulesLoading } = useAllKitAccessoryRules();
  const { products, isLoading: isProductsLoading } = useAllProducts();
  const toggleActive = useToggleKitAccessoryRuleActive();
  const removeRule = useRemoveKitAccessoryRule();

  const [isCreating, setIsCreating] = useState(false);
  const [editingRule, setEditingRule] = useState<KitAccessoryRule | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] =
    useState<KitAccessoryRuleId | null>(null);
  const [busyId, setBusyId] = useState<KitAccessoryRuleId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const productById = new Map(
    (products ?? []).map((product) => [product._id, product]),
  );

  async function handleToggleActive(rule: KitAccessoryRule) {
    setActionError(null);
    setBusyId(rule._id);
    try {
      await toggleActive({ ruleId: rule._id, active: !rule.active });
    } catch (err) {
      setActionError(
        extractConvexErrorMessage(
          err,
          "No pudimos actualizar el estado de la regla.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteRule(ruleId: KitAccessoryRuleId) {
    setActionError(null);
    setBusyId(ruleId);
    try {
      await removeRule(ruleId);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        extractConvexErrorMessage(err, "No pudimos eliminar la regla."),
      );
    } finally {
      setBusyId(null);
    }
  }

  const showForm = isCreating || editingRule !== null;
  const isLoading = isRulesLoading || isProductsLoading;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Reglas de accesorios por tipo de Kit Solar
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            Configura qué accesorios y componentes complementarios corresponden según el wataje del inversor y la cantidad de paneles.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingRule(null);
            setIsCreating(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Nueva regla de accesorios</span>
        </Button>
      </div>

      {showForm ? (
        <AdminKitAccessoryRuleForm
          key={editingRule?._id ?? "new-rule"}
          editingRule={editingRule}
          products={products ?? []}
          onSaved={() => {
            setIsCreating(false);
            setEditingRule(null);
          }}
          onCancel={() => {
            setIsCreating(false);
            setEditingRule(null);
          }}
        />
      ) : null}

      {actionError ? (
        <p
          className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg"
          role="alert"
        >
          {actionError}
        </p>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
            />
          ))}
        </div>
      ) : !rules || rules.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
            <SlidersHorizontal className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-ink">
            Todavía no definiste reglas de accesorios para kits
          </p>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Crea reglas por potencia del inversor (ej. 4 kW vs 12 kW) o cantidad de paneles (ej. 2 vs 4 o más) para proponer sus breakers, cables y estructuras correspondientes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => {
            const isBusy = busyId === rule._id;
            const isConfirmingDelete = confirmDeleteId === rule._id;
            const criteria = formatAccessoryRuleCriteria(rule);

            return (
              <article
                key={rule._id}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-ink">
                        {rule.name}
                      </h3>
                      <Badge tone={rule.active ? "success" : "neutral"}>
                        {rule.active ? "Activa" : "Inactiva"}
                      </Badge>
                    </div>
                    {rule.description ? (
                      <p className="text-xs text-ink-muted">
                        {rule.description}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 tabular-nums">
                      <Badge tone="info" icon={<Zap className="h-3 w-3" />}>
                        {criteria.inverterLabel}
                      </Badge>
                      <Badge tone="neutral">{criteria.panelsLabel}</Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(rule)}
                    >
                      {rule.active ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Desactivar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Activar</span>
                        </>
                      )}
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setIsCreating(false);
                        setEditingRule(rule);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </Button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5 pl-2 border-l border-border">
                        <Button
                          variant="danger"
                          size="sm"
                          isLoading={isBusy}
                          onClick={() => void handleDeleteRule(rule._id)}
                        >
                          Confirmar borrado
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setConfirmDeleteId(rule._id)}
                        aria-label={`Eliminar regla ${rule.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                <ul className="space-y-1.5 border-t border-border pt-3 text-sm">
                  {rule.items.map((entry) => {
                    const product = productById.get(entry.productId);
                    const lineKitCost = product
                      ? calculateKitItemsNetCost([
                          {
                            qty: entry.qty,
                            unitPrice: product.price,
                            wholesalePrice: product.wholesalePrice,
                          },
                        ])
                      : 0;

                    return (
                      <li
                        key={`${rule._id}-${entry.productId}`}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-ink">
                            <strong className="tabular-nums">
                              {entry.qty}×
                            </strong>{" "}
                            {product
                              ? product.name
                              : "Producto eliminado del inventario"}
                          </span>
                          <RuleItemStatusBadges
                            product={product}
                            requiredQty={entry.qty}
                          />
                        </div>

                        {product ? (
                          <span className="text-xs font-semibold text-ink-muted tabular-nums">
                            {formatCurrency(lineKitCost)} (tarifa Kit)
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
