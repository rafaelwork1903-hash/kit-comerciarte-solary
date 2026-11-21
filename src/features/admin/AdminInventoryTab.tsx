import { useState } from "react";
import {
  Eye,
  EyeOff,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  ProductThumbnail,
} from "@/components/ui";
import {
  useAllProducts,
  useCategories,
  useRemoveProduct,
  useToggleProductActive,
  type Product,
  type ProductId,
} from "@/lib/data";
import {
  formatCompactWattage,
  formatCurrency,
  formatInverterVoltage,
  getProductTypeSingular,
} from "@/lib/format";
import { AdminCategoryManager } from "./AdminCategoryManager";
import { AdminProductForm } from "./AdminProductForm";

export function AdminInventoryTab() {
  const { products, isLoading } = useAllProducts();
  const { categories } = useCategories();
  const toggleActive = useToggleProductActive();
  const removeProduct = useRemoveProduct();

  const [isCreating, setIsCreating] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<ProductId | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<ProductId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleProducts = (products ?? []).filter((product) => {
    if (!normalizedSearch) return true;
    return (
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.brand.toLowerCase().includes(normalizedSearch) ||
      product.type.toLowerCase().includes(normalizedSearch)
    );
  });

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
        <AdminCategoryManager
          categories={categories}
          onClose={() => setShowCategoryManager(false)}
        />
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
            const wholesalePrice = product.wholesalePrice;
            const inverterVoltage =
              product.type === "inversor"
                ? formatInverterVoltage(
                    product.inputVoltage,
                    product.outputVoltage,
                  )
                : null;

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
                      {wholesalePrice === undefined ? (
                        <Badge tone="warning">Sin precio mayorista</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {product.brand} · {getProductTypeSingular(product.type)} ·{" "}
                      {product.wattage > 0
                        ? `${formatCompactWattage(product.wattage)} · `
                        : "Sin wataje · "}
                      {inverterVoltage ? `${inverterVoltage} · ` : ""}
                      Minorista:{" "}
                      <strong className="text-ink">
                        {formatCurrency(product.price)}
                      </strong>{" "}
                      · Mayorista (Kit):{" "}
                      {wholesalePrice !== undefined ? (
                        <strong className="text-ink">
                          {formatCurrency(wholesalePrice)}
                        </strong>
                      ) : (
                        <strong className="text-warning-fg">
                          Sin definir (usa minorista)
                        </strong>
                      )}{" "}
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
