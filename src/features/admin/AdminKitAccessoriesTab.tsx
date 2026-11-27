import { useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  PackagePlus,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  FieldLabel,
  Input,
  Select,
} from "@/components/ui";
import {
  isCoreKitProductType,
  resolveWholesaleUnitPrice,
  useAllKitAccessoryRules,
  useAllProducts,
  useCreateKitAccessoryRule,
  useRemoveKitAccessoryRule,
  useToggleKitAccessoryRuleActive,
  useUpdateKitAccessoryRule,
  type KitAccessoryRule,
  type KitAccessoryRuleId,
  type Product,
  type ProductId,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import {
  formatAccessoryRuleCriteria,
  formatCurrency,
  getProductTypeSingular,
} from "@/lib/format";

type DraftRuleItem = {
  productId: ProductId;
  qty: number;
};

function parseOptionalNumberInput(
  raw: string,
  label: string,
  options: { integerOnly?: boolean; minValue?: number } = {},
): { value: number | undefined; error: string | null } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { value: undefined, error: null };
  }
  const num = Number(trimmed);
  const minVal = options.minValue ?? 0;
  if (!Number.isFinite(num) || num < minVal) {
    return {
      value: undefined,
      error: `${label} debe ser un número mayor o igual a ${minVal}.`,
    };
  }
  if (options.integerOnly && !Number.isInteger(num)) {
    return {
      value: undefined,
      error: `${label} debe ser un número entero.`,
    };
  }
  return { value: num, error: null };
}

function AdminKitAccessoryRuleForm({
  editingRule,
  products,
  onSaved,
  onCancel,
}: {
  editingRule: KitAccessoryRule | null;
  products: Product[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const createRule = useCreateKitAccessoryRule();
  const updateRule = useUpdateKitAccessoryRule();

  const sortedProducts = [...products].sort((a, b) => {
    const aIsCore = isCoreKitProductType(a.type) ? 1 : 0;
    const bIsCore = isCoreKitProductType(b.type) ? 1 : 0;
    if (aIsCore !== bIsCore) return aIsCore - bIsCore;
    return a.name.localeCompare(b.name, "es");
  });

  const [name, setName] = useState(editingRule?.name ?? "");
  const [description, setDescription] = useState(
    editingRule?.description ?? "",
  );
  const [minInverterWattage, setMinInverterWattage] = useState(
    editingRule?.minInverterWattage !== undefined
      ? String(editingRule.minInverterWattage)
      : "",
  );
  const [maxInverterWattage, setMaxInverterWattage] = useState(
    editingRule?.maxInverterWattage !== undefined
      ? String(editingRule.maxInverterWattage)
      : "",
  );
  const [minPanels, setMinPanels] = useState(
    editingRule?.minPanels !== undefined ? String(editingRule.minPanels) : "",
  );
  const [maxPanels, setMaxPanels] = useState(
    editingRule?.maxPanels !== undefined ? String(editingRule.maxPanels) : "",
  );
  const [items, setItems] = useState<DraftRuleItem[]>(
    editingRule?.items ? editingRule.items.map((item) => ({ ...item })) : [],
  );
  const [active, setActive] = useState(editingRule?.active ?? true);

  const [selectedProductId, setSelectedProductId] = useState<string>(
    sortedProducts[0]?._id ?? "",
  );
  const [selectedQty, setSelectedQty] = useState("1");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const productById = new Map(products.map((product) => [product._id, product]));

  function handleAddAccessoryItem() {
    setFormError(null);
    if (!selectedProductId) {
      setFormError("Selecciona un producto del inventario para agregarlo.");
      return;
    }
    const parsedQty = Number(selectedQty);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setFormError("La cantidad del accesorio debe ser un entero mayor o igual a 1.");
      return;
    }

    const targetId = selectedProductId as ProductId;
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (entry) => entry.productId === targetId,
      );
      if (existingIndex === -1) {
        return [...prev, { productId: targetId, qty: parsedQty }];
      }
      const next = [...prev];
      next[existingIndex] = {
        productId: targetId,
        qty: next[existingIndex].qty + parsedQty,
      };
      return next;
    });
    setSelectedQty("1");
  }

  function handleUpdateItemQty(productId: ProductId, nextQty: number) {
    if (!Number.isInteger(nextQty) || nextQty <= 0) {
      setItems((prev) => prev.filter((entry) => entry.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((entry) =>
        entry.productId === productId ? { ...entry, qty: nextQty } : entry,
      ),
    );
  }

  function handleRemoveItem(productId: ProductId) {
    setItems((prev) => prev.filter((entry) => entry.productId !== productId));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("El nombre de la regla es obligatorio.");
      return;
    }

    const minWattRes = parseOptionalNumberInput(
      minInverterWattage,
      "El wataje mínimo del inversor",
      { minValue: 0 },
    );
    if (minWattRes.error) {
      setFormError(minWattRes.error);
      return;
    }

    const maxWattRes = parseOptionalNumberInput(
      maxInverterWattage,
      "El wataje máximo del inversor",
      { minValue: 0 },
    );
    if (maxWattRes.error) {
      setFormError(maxWattRes.error);
      return;
    }

    if (
      minWattRes.value !== undefined &&
      maxWattRes.value !== undefined &&
      maxWattRes.value < minWattRes.value
    ) {
      setFormError(
        "El wataje máximo del inversor debe ser mayor o igual al wataje mínimo.",
      );
      return;
    }

    const minPanelsRes = parseOptionalNumberInput(
      minPanels,
      "La cantidad mínima de paneles",
      { integerOnly: true, minValue: 1 },
    );
    if (minPanelsRes.error) {
      setFormError(minPanelsRes.error);
      return;
    }

    const maxPanelsRes = parseOptionalNumberInput(
      maxPanels,
      "La cantidad máxima de paneles",
      { integerOnly: true, minValue: 1 },
    );
    if (maxPanelsRes.error) {
      setFormError(maxPanelsRes.error);
      return;
    }

    if (
      minPanelsRes.value !== undefined &&
      maxPanelsRes.value !== undefined &&
      maxPanelsRes.value < minPanelsRes.value
    ) {
      setFormError(
        "La cantidad máxima de paneles debe ser mayor o igual a la mínima.",
      );
      return;
    }

    if (items.length === 0) {
      setFormError(
        "Agrega al menos un accesorio o componente complementario a la regla.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedDescription = description.trim();
      if (editingRule) {
        await updateRule({
          ruleId: editingRule._id,
          name: trimmedName,
          description: trimmedDescription || null,
          minInverterWattage: minWattRes.value ?? null,
          maxInverterWattage: maxWattRes.value ?? null,
          minPanels: minPanelsRes.value ?? null,
          maxPanels: maxPanelsRes.value ?? null,
          items,
          active,
        });
      } else {
        await createRule({
          name: trimmedName,
          description: trimmedDescription || undefined,
          minInverterWattage: minWattRes.value,
          maxInverterWattage: maxWattRes.value,
          minPanels: minPanelsRes.value,
          maxPanels: maxPanelsRes.value,
          items,
          active,
        });
      }
      onSaved();
    } catch (err) {
      setFormError(
        extractConvexErrorMessage(
          err,
          "No pudimos guardar la regla de accesorios.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={
        editingRule
          ? `Editar regla ${editingRule.name}`
          : "Nueva regla de accesorios para kits"
      }
      className="rounded-[var(--radius-card)] border border-border-strong bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-base font-bold text-ink">
            {editingRule
              ? "Editar regla de accesorios"
              : "Nueva regla de accesorios para Kit Solar"}
          </h2>
          <p className="text-xs text-ink-muted">
            Define el rango de potencia del inversor y/o la cantidad de paneles solares para sugerir automáticamente sus breakers, protecciones o bases.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldLabel
          htmlFor="rule-name"
          label="Nombre de la regla"
          hint="Ej. Protecciones para inversor 4 a 6 kW o Bases para 4 paneles."
        >
          <Input
            id="rule-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Breakers y cableado inversor 4-6 kW"
            required
          />
        </FieldLabel>

        <FieldLabel
          htmlFor="rule-description"
          label="Descripción opcional"
          hint="Nota visible para orientar al cliente sobre estos accesorios."
        >
          <Input
            id="rule-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Dimensionado según amperaje del inversor"
          />
        </FieldLabel>
      </div>

      <div className="border-t border-border pt-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-ink">
            Condiciones técnicas del kit
          </h3>
          <p className="text-xs text-ink-muted">
            Puedes definir una regla solo por wataje de inversor, solo por cantidad de paneles o combinando ambos criterios.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldLabel
            htmlFor="rule-min-wattage"
            label="Wataje mínimo de inversor (W)"
            hint="Ej. 4000 para 4 kW. Dejar vacío si no tiene mínimo."
          >
            <Input
              id="rule-min-wattage"
              type="number"
              min={0}
              step={1}
              value={minInverterWattage}
              onChange={(e) => setMinInverterWattage(e.target.value)}
              placeholder="Sin mínimo (0 W)"
              className="tabular-nums"
            />
          </FieldLabel>

          <FieldLabel
            htmlFor="rule-max-wattage"
            label="Wataje máximo de inversor (W)"
            hint="Ej. 6000 para 6 kW. Dejar vacío si aplica sin tope."
          >
            <Input
              id="rule-max-wattage"
              type="number"
              min={0}
              step={1}
              value={maxInverterWattage}
              onChange={(e) => setMaxInverterWattage(e.target.value)}
              placeholder="Sin límite superior"
              className="tabular-nums"
            />
          </FieldLabel>

          <FieldLabel
            htmlFor="rule-min-panels"
            label="Cantidad mínima de paneles"
            hint="Ej. 4 paneles. Dejar vacío si aplica desde 1 panel."
          >
            <Input
              id="rule-min-panels"
              type="number"
              min={1}
              step={1}
              value={minPanels}
              onChange={(e) => setMinPanels(e.target.value)}
              placeholder="Desde 1 panel"
              className="tabular-nums"
            />
          </FieldLabel>

          <FieldLabel
            htmlFor="rule-max-panels"
            label="Cantidad máxima de paneles"
            hint="Ej. 6 paneles. Dejar vacío si aplica para N paneles."
          >
            <Input
              id="rule-max-panels"
              type="number"
              min={1}
              step={1}
              value={maxPanels}
              onChange={(e) => setMaxPanels(e.target.value)}
              placeholder="Sin máximo de paneles"
              className="tabular-nums"
            />
          </FieldLabel>
        </div>
      </div>

      <div className="border-t border-border pt-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-ink">
            Accesorios y componentes asociados
          </h3>
          <p className="text-xs text-ink-muted">
            Selecciona los artículos del inventario y la cantidad requerida cuando un kit cumpla esta regla.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px_auto] items-end gap-3">
          <FieldLabel htmlFor="rule-product-select" label="Producto o accesorio">
            <Select
              id="rule-product-select"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
            >
              {sortedProducts.length === 0 ? (
                <option value="">No hay productos en inventario</option>
              ) : (
                sortedProducts.map((product) => {
                  const kitPrice = resolveWholesaleUnitPrice({
                    unitPrice: product.price,
                    wholesalePrice: product.wholesalePrice,
                  });
                  return (
                    <option key={product._id} value={product._id}>
                      {product.name} ({getProductTypeSingular(product.type)}) ·{" "}
                      {formatCurrency(kitPrice)} Kit · Stock: {product.stock}
                    </option>
                  );
                })
              )}
            </Select>
          </FieldLabel>

          <FieldLabel htmlFor="rule-product-qty" label="Cantidad">
            <Input
              id="rule-product-qty"
              type="number"
              min={1}
              step={1}
              value={selectedQty}
              onChange={(e) => setSelectedQty(e.target.value)}
              className="tabular-nums"
            />
          </FieldLabel>

          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={sortedProducts.length === 0}
            onClick={handleAddAccessoryItem}
          >
            <PackagePlus className="h-4 w-4 text-action" />
            <span>Agregar ítem</span>
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-3 text-xs text-ink-muted">
            Todavía no agregaste accesorios a esta regla. Elige un producto arriba y pulsa "Agregar ítem".
          </p>
        ) : (
          <ul className="divide-y divide-border border-t border-b border-border">
            {items.map((entry) => {
              const product = productById.get(entry.productId);
              const kitUnitPrice = product
                ? resolveWholesaleUnitPrice({
                    unitPrice: product.price,
                    wholesalePrice: product.wholesalePrice,
                  })
                : 0;

              return (
                <li
                  key={entry.productId}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {product ? product.name : "Producto no disponible"}
                      </span>
                      {product ? (
                        <span className="text-xs text-ink-muted">
                          ({getProductTypeSingular(product.type)})
                        </span>
                      ) : (
                        <Badge tone="warning">Eliminado</Badge>
                      )}
                      {product && !product.active ? (
                        <Badge tone="warning">Oculto en catálogo</Badge>
                      ) : null}
                      {product && product.stock < entry.qty ? (
                        <Badge tone="warning">
                          Stock insuficiente ({product.stock})
                        </Badge>
                      ) : null}
                    </div>
                    {product ? (
                      <p className="text-xs text-ink-muted tabular-nums">
                        Tarifa Kit: {formatCurrency(kitUnitPrice)} c/u · Subtotal:{" "}
                        <strong className="text-ink">
                          {formatCurrency(kitUnitPrice * entry.qty)}
                        </strong>
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label
                      htmlFor={`rule-item-qty-${entry.productId}`}
                      className="sr-only"
                    >
                      Cantidad para {product?.name ?? entry.productId}
                    </label>
                    <Input
                      id={`rule-item-qty-${entry.productId}`}
                      type="number"
                      min={1}
                      step={1}
                      value={entry.qty}
                      onChange={(e) =>
                        handleUpdateItemQty(
                          entry.productId,
                          Number(e.target.value),
                        )
                      }
                      className="w-20 text-center tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="dangerOutline"
                      size="sm"
                      onClick={() => handleRemoveItem(entry.productId)}
                      aria-label={`Quitar ${product?.name ?? "accesorio"} de la regla`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <label className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-5 w-5 rounded border-border-strong accent-action cursor-pointer"
          />
          <span>Regla activa para Kits Solares</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="md" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {editingRule ? "Guardar cambios" : "Crear regla"}
          </Button>
        </div>
      </div>

      {formError ? (
        <p
          className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg"
          role="alert"
        >
          {formError}
        </p>
      ) : null}
    </form>
  );
}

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
                      <Badge
                        tone="info"
                        icon={<Zap className="h-3 w-3" />}
                      >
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
                    const kitPrice = product
                      ? resolveWholesaleUnitPrice({
                          unitPrice: product.price,
                          wholesalePrice: product.wholesalePrice,
                        })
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
                          {product ? (
                            <span className="text-xs text-ink-muted">
                              ({getProductTypeSingular(product.type)})
                            </span>
                          ) : (
                            <Badge tone="warning">Producto no disponible</Badge>
                          )}
                          {product && !product.active ? (
                            <Badge tone="warning">Oculto en catálogo</Badge>
                          ) : null}
                          {product && product.stock < entry.qty ? (
                            <Badge tone="warning">
                              Stock insuficiente ({product.stock})
                            </Badge>
                          ) : null}
                        </div>

                        {product ? (
                          <span className="text-xs font-semibold text-ink-muted tabular-nums">
                            {formatCurrency(kitPrice * entry.qty)} (tarifa Kit)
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
