import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { Button, FieldLabel, Input } from "@/components/ui";
import {
  useCreateCategory,
  useRemoveCategory,
  type CategoryDefinition,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";

export function AdminCategoryManager({
  categories,
  onClose,
}: {
  categories: CategoryDefinition[];
  onClose: () => void;
}) {
  const createCategory = useCreateCategory();
  const removeCategory = useRemoveCategory();

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryHasWattage, setNewCategoryHasWattage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateCategory(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      setError("El nombre de la categoría debe tener al menos 2 caracteres.");
      return;
    }

    setIsSaving(true);
    try {
      await createCategory({
        label: trimmed,
        hasWattage: newCategoryHasWattage,
      });
      setNewCategoryName("");
      setNewCategoryHasWattage(false);
    } catch (err) {
      setError(extractConvexErrorMessage(err, "No pudimos crear la categoría."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteCategory(label: string) {
    setError(null);
    try {
      await removeCategory(label);
    } catch (err) {
      setError(
        extractConvexErrorMessage(
          err,
          "No pudimos eliminar la categoría personalizada.",
        ),
      );
    }
  }

  return (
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
          onClick={onClose}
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
          error={error}
        >
          <Input
            id="new-category-name"
            type="text"
            placeholder="Ej. Estructuras de montaje"
            value={newCategoryName}
            onChange={(e) => {
              setNewCategoryName(e.target.value);
              if (error) setError(null);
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
          isLoading={isSaving}
        >
          <Plus className="h-4 w-4" />
          <span>Crear categoría</span>
        </Button>
      </form>
    </section>
  );
}
