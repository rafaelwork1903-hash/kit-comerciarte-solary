import { useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  FieldLabel,
  Input,
  ProductThumbnail,
} from "@/components/ui";
import {
  useAllProducts,
  useCategories,
  useCreateCategory,
  useRemoveCategory,
  useRemoveProduct,
  useToggleProductActive,
  type Product,
  type ProductId,
} from "@/lib/data";
import {
  extractConvexErrorMessage,
  formatCompactWattage,
  formatCurrency,
  getProductTypeSingular,
  INVERTER_VOLTAGE_LABELS,
} from "@/lib/format";
import { AdminProductForm } from "./AdminProductForm";

export function AdminInventoryTab() {
  const { products, isLoading } = useAllProducts();
  const { categories } = useCategories();
  const createCategory = useCreateCategory();
  const removeCategory = useRemoveCategory();
  const toggleActive = useToggleProductActive();
  const removeProduct = useRemoveProduct();

  const [isCreating, setIsCreating] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<ProductId | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<ProductId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryHasWattage, setNewCategoryHasWattage] = useState(false);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleProducts = (products ?? []).filter((product) => {
    if (!normalizedSearch) return true;
    return (
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.brand.toLowerCase().includes(normalizedSearch) ||
      product.type.toLowerCase().includes(normalizedSearch)
    );
  });

  async function handleCreateCategory(event: FormEvent) {
    event.preventDefault();
    setCategoryError(null);
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      setCategoryError(
        "El nombre de la categoría debe tener al menos 2 caracteres.",
      );
      return;
    }

    setIsSavingCategory(true);
    try {
      await createCategory({
        label: trimmed,
        hasWattage: newCategoryHasWattage,
      });
      setNewCategoryName("");
      setNewCategoryHasWattage(false);
    } catch (err) {
      setCategoryError(
        extractConvexErrorMessage(err, "No pudimos crear la categoría."),
      );
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function handleDeleteCategory(label: string) {
    setCategoryError(null);
    try {
      await removeCategory(label);
    } catch (err) {
      setCategoryError(
        extractConvexErrorMessage(
          err,
          "No pudimos eliminar la categoría personalizada.",
        ),
      );
    }
  }

  async function handleToggle(product: Product) {
    setActionError(null);
    setBusyId(product._id);
    try {
      await toggleActive({ productId: product._id, active: !product.active });
    } catch {
      setActionError("No pudimos cambiar la visibilidad del producto.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(productId: ProductId) {
    setActionError(null);
    setBusyId(productId);
    try {
      await removeProduct(productId);
      setConfirmDeleteId(null);
    } catch {
      setActionError("No pudimos eliminar el producto.");
    } finally {
      setBusyId(null);
    }
  }

  const showForm = isCreating || editingProduct !== null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-60 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar inventario por nombre o marca..."
            aria-label="Filtrar inventario"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setShowCategoryManager((prev) => !prev)}
          >
            <FolderPlus className="h-4 w-4 text-action" />
            <span>Categorías ({categories.length})</span>
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setEditingProduct(null);
              setIsCreating(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo equipo</span>
          </Button>
        </div>
      </div>

      {showCategoryManager ? (
        <section
          aria-label="Gestión de categorías"
          className="rounded-[var(--radius-card)] border border-border-strong bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                Categorías de equipos
              </h2>
              <p className="text-xs text-ink-muted">
                Crea nuevas categorías (por ejemplo: Estructuras, Protecciones, Herrajes) e indica si sus productos llevan wataje en Watts (W) o no.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCategoryManager(false)}
              aria-label="Cerrar gestión de categorías"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat.key}
                className="inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-pill)] border border-border-strong bg-surface-muted px-3 py-1 text-xs"
              >
                <span className="font-semibold text-ink">{cat.label}</span>
                <span className="text-ink-muted">
                  ({cat.hasWattage ? "con W" : "sin W"})
                </span>
                {!cat.system ? (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(cat.key)}
                    aria-label={`Eliminar categoría ${cat.label}`}
                    className="ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-subtle hover:bg-error-bg hover:text-error-fg cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-3 border-t border-border pt-3.5"
          >
            <FieldLabel
              htmlFor="new-category-name"
              label="Nueva categoría"
              error={categoryError}
            >
              <Input
                id="new-category-name"
                type="text"
                placeholder="Ej. Estructuras de montaje"
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value);
                  if (categoryError) setCategoryError(null);
                }}
              />
            </FieldLabel>

            <label className="flex min-h-11 items-center gap-2.5 rounded-[var(--radius-control)] border border-border bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={newCategoryHasWattage}
                onChange={(e) => setNewCategoryHasWattage(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong accent-action cursor-pointer"
              />
              <span>Posee wataje (W)</span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSavingCategory}
            >
              <Plus className="h-4 w-4" />
              <span>Crear categoría</span>
            </Button>
          </form>
        </section>
      ) : null}

      {showForm ? (
        <AdminProductForm
          key={editingProduct?._id ?? "new"}
          editingProduct={editingProduct}
          onSaved={() => {
            setIsCreating(false);
            setEditingProduct(null);
          }}
          onCancel={() => {
            setIsCreating(false);
            setEditingProduct(null);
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
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
            />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <p className="text-base font-bold text-ink">
            Sin equipos para mostrar
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Crea el primer producto solar con el botón "Nuevo equipo".
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProducts.map((product) => {
            const isBusy = busyId === product._id;
            const isConfirmingDelete = confirmDeleteId === product._id;

            return (
              <article
                key={product._id}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <ProductThumbnail
                    src={product.photos[0]}
                    alt={product.name}
                    type={product.type}
                    size="sm"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-ink">
                        {product.name}
                      </h3>
                      <Badge tone={product.active ? "success" : "neutral"}>
                        {product.active ? "Visible" : "Oculto"}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {product.brand} · {getProductTypeSingular(product.type)} ·{" "}
                      {product.wattage > 0
                        ? `${formatCompactWattage(product.wattage)} · `
                        : "Sin wataje · "}
                      {product.type === "inversor" &&
                      (product.inputVoltage || product.outputVoltage)
                        ? `Carga ${product.inputVoltage ? INVERTER_VOLTAGE_LABELS[product.inputVoltage] : "—"} / Salida ${product.outputVoltage ? INVERTER_VOLTAGE_LABELS[product.outputVoltage] : "—"} · `
                        : ""}
                      <strong className="text-ink">
                        {formatCurrency(product.price)}
                      </strong>{" "}
                      · Stock:{" "}
                      <strong
                        className={
                          product.stock === 0 ? "text-error-fg" : "text-ink"
                        }
                      >
                        {product.stock}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleToggle(product)}
                  >
                    {product.active ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Ocultar</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Mostrar</span>
                      </>
                    )}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setIsCreating(false);
                      setEditingProduct(product);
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
                        onClick={() => void handleDelete(product._id)}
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
                    <div className="pl-2">
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setConfirmDeleteId(product._id)}
                        aria-label={`Eliminar ${product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
