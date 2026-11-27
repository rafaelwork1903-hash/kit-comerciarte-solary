import { useState, type FormEvent } from "react";
import { Minus, PackagePlus, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  FieldLabel,
  Input,
  Select,
} from "@/components/ui";
import {
  calculateKitItemsNetCost,
  isCoreKitProductType,
  resolveWholesaleUnitPrice,
  useCreateKitAccessoryRule,
  useUpdateKitAccessoryRule,
  type KitAccessoryRule,
  type Product,
  type ProductId,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import { formatCurrency, getProductTypeSingular } from "@/lib/format";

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

/**
 * Semantic status badges for a product referenced inside a kit accessory rule.
 */
export function RuleItemStatusBadges({
  product,
  requiredQty,
}: {
  product: Product | undefined;
  requiredQty: number;
}) {
  if (!product) {
    return <Badge tone="warning">Producto no disponible</Badge>;
  }

  return (
    <>
      <span className="text-xs text-ink-muted">
        ({getProductTypeSingular(product.type)})
      </span>
      {!product.active ? (
        <Badge tone="warning">Oculto en catálogo</Badge>
      ) : null}
      {product.stock < requiredQty ? (
        <Badge tone="warning">Stock insuficiente ({product.stock})</Badge>
      ) : null}
    </>
  );
}

export function AdminKitAccessoryRuleForm({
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

  const accessoryProducts = products
    .filter((product) => !isCoreKitProductType(product.type))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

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

  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [selectedQty, setSelectedQty] = useState("1");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveSelectedProductId =
    selectedProductId &&
    accessoryProducts.some((product) => product._id === selectedProductId)
      ? selectedProductId
      : (accessoryProducts[0]?._id ?? "");

  const productById = new Map(products.map((product) => [product._id, product]));

  function handleAddAccessoryItem() {
    setFormError(null);
    if (!effectiveSelectedProductId) {
      setFormError(
        "Crea primero un accesorio o componente complementario en Inventario.",
      );
      return;
    }
    const parsedQty = Number(selectedQty);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setFormError(
        "La cantidad del accesorio debe ser un entero mayor o igual a 1.",
      );
      return;
    }

    const targetId = effectiveSelectedProductId as ProductId;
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

  function handleStepItemQty(productId: ProductId, delta: number) {
    setItems((prev) =>
      prev.map((entry) =>
        entry.productId === productId
          ? { ...entry, qty: Math.max(1, entry.qty + delta) }
          : entry,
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

    if (items.some((entry) => !productById.has(entry.productId))) {
      setFormError(
        "Quita los productos no disponibles antes de guardar los cambios de la regla.",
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
          hint="Nota interna opcional para identificar cuándo aplicar esta regla."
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
            Selecciona los accesorios o componentes complementarios del inventario y la cantidad requerida cuando un kit cumpla esta regla.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px_auto] items-end gap-3">
          <FieldLabel htmlFor="rule-product-select" label="Accesorio o componente">
            <Select
              id="rule-product-select"
              value={effectiveSelectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              disabled={accessoryProducts.length === 0}
            >
              {accessoryProducts.length === 0 ? (
                <option value="">
                  Crea primero accesorios o categorías complementarias en Inventario
                </option>
              ) : (
                accessoryProducts.map((product) => {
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
            disabled={accessoryProducts.length === 0}
            onClick={handleAddAccessoryItem}
          >
            <PackagePlus className="h-4 w-4 text-action" />
            <span>Agregar ítem</span>
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-3 text-xs text-ink-muted">
            Todavía no agregaste accesorios a esta regla. Elige un componente arriba y pulsa "Agregar ítem".
          </p>
        ) : (
          <ul className="divide-y divide-border border-t border-b border-border">
            {items.map((entry) => {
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
                      <RuleItemStatusBadges
                        product={product}
                        requiredQty={entry.qty}
                      />
                    </div>
                    {product ? (
                      <p className="text-xs text-ink-muted tabular-nums">
                        Tarifa Kit: {formatCurrency(kitUnitPrice)} c/u · Subtotal:{" "}
                        <strong className="text-ink">
                          {formatCurrency(lineKitCost)}
                        </strong>
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-[var(--radius-control)] border border-border-strong bg-surface">
                      <button
                        type="button"
                        disabled={entry.qty <= 1}
                        onClick={() => handleStepItemQty(entry.productId, -1)}
                        aria-label={`Reducir cantidad de ${product?.name ?? "accesorio"}`}
                        className="flex h-11 w-11 items-center justify-center text-ink hover:bg-surface-muted disabled:opacity-40 rounded-l-[var(--radius-control)] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span
                        aria-label={`Cantidad de ${product?.name ?? "accesorio"}`}
                        className="min-w-8 text-center text-xs font-bold text-ink tabular-nums"
                      >
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepItemQty(entry.productId, 1)}
                        aria-label={`Aumentar cantidad de ${product?.name ?? "accesorio"}`}
                        className="flex h-11 w-11 items-center justify-center text-ink hover:bg-surface-muted rounded-r-[var(--radius-control)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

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
