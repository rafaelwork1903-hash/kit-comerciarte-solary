import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Save, Trash2, X } from "lucide-react";
import {
  Button,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import {
  useCategories,
  useCreateProduct,
  useUpdateProduct,
  useUploadProductPhoto,
  type InverterVoltage,
  type Product,
  type ProductType,
} from "@/lib/data";
import { extractConvexErrorMessage } from "@/lib/errors";
import { INVERTER_VOLTAGE_LABELS } from "@/lib/format";

const VOLTAGE_OPTIONS: InverterVoltage[] = ["110", "220", "dual"];

export function AdminProductForm({
  editingProduct,
  onSaved,
  onCancel,
}: {
  editingProduct: Product | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const uploadPhoto = useUploadProductPhoto();
  const { categories } = useCategories();

  const [name, setName] = useState(editingProduct?.name ?? "");
  const [brand, setBrand] = useState(editingProduct?.brand ?? "");
  const [type, setType] = useState<ProductType>(
    editingProduct?.type ?? "panel",
  );
  const [wattage, setWattage] = useState(
    String(editingProduct?.wattage ?? 550),
  );
  const [inputVoltage, setInputVoltage] = useState<InverterVoltage>(
    editingProduct?.inputVoltage ?? "dual",
  );
  const [outputVoltage, setOutputVoltage] = useState<InverterVoltage>(
    editingProduct?.outputVoltage ?? "dual",
  );
  const [price, setPrice] = useState(String(editingProduct?.price ?? ""));
  const [wholesalePrice, setWholesalePrice] = useState(
    String(editingProduct?.wholesalePrice ?? editingProduct?.price ?? ""),
  );
  const [stock, setStock] = useState(String(editingProduct?.stock ?? 10));
  const [description, setDescription] = useState(
    editingProduct?.description ?? "",
  );
  const [photos, setPhotos] = useState<string[]>(editingProduct?.photos ?? []);
  const [active, setActive] = useState(editingProduct?.active ?? true);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = categories.some((cat) => cat.key === type)
    ? categories
    : [
        ...categories,
        {
          key: type,
          label: type,
          singular: type,
          hasWattage: (editingProduct?.wattage ?? 0) > 0,
          system: false,
        },
      ];
  const selectedCategory = categoryOptions.find((cat) => cat.key === type);
  const categoryHasWattage = selectedCategory?.hasWattage ?? true;
  const isInverter = type === "inversor";
  const isLegacyMissingWholesale =
    editingProduct !== null && editingProduct.wholesalePrice === undefined;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setIsUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadPhoto(file);
        uploadedUrls.push(url);
      }
      setPhotos((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setError(
        extractConvexErrorMessage(
          err,
          "No pudimos subir las fotos. Intenta de nuevo.",
        ),
      );
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  function handleRemovePhoto(urlToRemove: string) {
    setPhotos((prev) => prev.filter((url) => url !== urlToRemove));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length === 0 || brand.trim().length === 0) {
      setError("Completa el nombre y la marca del equipo.");
      return;
    }
    if (categoryHasWattage && wattage.trim().length === 0) {
      setError("Ingresa el wataje del equipo en Watts (W).");
      return;
    }
    if (price.trim().length === 0) {
      setError("Ingresa el precio minorista del equipo.");
      return;
    }
    if (wholesalePrice.trim().length === 0) {
      setError("Ingresa el precio mayorista del equipo para Kits Solares.");
      return;
    }
    if (stock.trim().length === 0) {
      setError("Ingresa el stock disponible.");
      return;
    }

    const parsedWattage = categoryHasWattage ? Number(wattage) : 0;
    const parsedPrice = Number(price);
    const parsedWholesalePrice = Number(wholesalePrice);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedWattage) || parsedWattage < 0) {
      setError("El wataje debe ser un número mayor o igual a 0.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Ingresa un precio minorista válido mayor o igual a 0.");
      return;
    }
    if (!Number.isFinite(parsedWholesalePrice) || parsedWholesalePrice < 0) {
      setError("Ingresa un precio mayorista válido mayor o igual a 0.");
      return;
    }
    if (parsedWholesalePrice > parsedPrice) {
      setError(
        "El precio mayorista no puede ser mayor que el precio minorista.",
      );
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError("El stock debe ser un número entero mayor o igual a 0.");
      return;
    }

    const payload = {
      name: name.trim(),
      brand: brand.trim(),
      type,
      wattage: parsedWattage,
      price: parsedPrice,
      wholesalePrice: parsedWholesalePrice,
      stock: parsedStock,
      description: description.trim(),
      photos,
      active,
      ...(isInverter ? { inputVoltage, outputVoltage } : {}),
    };

    setIsSaving(true);
    try {
      if (editingProduct) {
        await updateProduct({
          productId: editingProduct._id,
          ...payload,
        });
      } else {
        await createProduct(payload);
      }
      onSaved();
    } catch (err) {
      setError(
        extractConvexErrorMessage(
          err,
          "No se pudo guardar el producto en el inventario.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[var(--radius-card)] border border-border-strong bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-lg font-bold text-ink">
          {editingProduct ? "Editar equipo" : "Agregar nuevo equipo"}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cerrar formulario"
          className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldLabel htmlFor="prod-name" label="Nombre del equipo">
          <Input
            id="prod-name"
            required
            placeholder="Ej. Panel Monocristalino 550W"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FieldLabel>

        <FieldLabel htmlFor="prod-brand" label="Marca">
          <Input
            id="prod-brand"
            required
            placeholder="Ej. JA Solar"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
        </FieldLabel>

        <FieldLabel
          htmlFor="prod-type"
          label="Categoría"
          hint={
            categoryHasWattage
              ? undefined
              : "Esta categoría no tiene wataje"
          }
        >
          <Select
            id="prod-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {categoryOptions.map((category) => (
              <option key={category.key} value={category.key}>
                {category.singular}
              </option>
            ))}
          </Select>
        </FieldLabel>

        <div
          className={`grid gap-2.5 ${categoryHasWattage ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {categoryHasWattage ? (
            <FieldLabel htmlFor="prod-wattage" label="Wataje (W)">
              <Input
                id="prod-wattage"
                type="number"
                min="0"
                step="1"
                required
                className="tabular-nums"
                value={wattage}
                onChange={(e) => setWattage(e.target.value)}
              />
            </FieldLabel>
          ) : null}

          <FieldLabel htmlFor="prod-stock" label="Stock disponible">
            <Input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              required
              className="tabular-nums"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />
          </FieldLabel>
        </div>

        <FieldLabel
          htmlFor="prod-price"
          label="Precio minorista (USD)"
          hint="Visible en el catálogo público."
        >
          <Input
            id="prod-price"
            type="number"
            min="0"
            step="0.01"
            required
            placeholder="0.00"
            className="tabular-nums"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </FieldLabel>

        <FieldLabel
          htmlFor="prod-wholesale-price"
          label="Precio mayorista / Kit (USD)"
          hint={
            isLegacyMissingWholesale
              ? "Aún sin precio mayorista definido (se precargó el minorista). Uso interno para Kits Solares; no se muestra en el catálogo."
              : "Uso interno para calcular el descuento automático en Kits Solares; no se muestra en el catálogo."
          }
        >
          <Input
            id="prod-wholesale-price"
            type="number"
            min="0"
            step="0.01"
            required
            placeholder="0.00"
            className="tabular-nums"
            value={wholesalePrice}
            onChange={(e) => setWholesalePrice(e.target.value)}
          />
        </FieldLabel>
      </div>

      {isInverter ? (
        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-[var(--radius-control)] border border-border bg-surface-muted p-3.5">
          <legend className="px-1 text-sm font-semibold text-ink">
            Voltaje del inversor
          </legend>
          <FieldLabel
            htmlFor="prod-input-voltage"
            label="Voltaje para cargar las baterías"
            hint="Entrada desde la red eléctrica"
          >
            <Select
              id="prod-input-voltage"
              value={inputVoltage}
              onChange={(e) =>
                setInputVoltage(e.target.value as InverterVoltage)
              }
            >
              {VOLTAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {INVERTER_VOLTAGE_LABELS[option]}
                </option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel
            htmlFor="prod-output-voltage"
            label="Voltaje que entrega a la vivienda"
            hint="Salida hacia la casa"
          >
            <Select
              id="prod-output-voltage"
              value={outputVoltage}
              onChange={(e) =>
                setOutputVoltage(e.target.value as InverterVoltage)
              }
            >
              {VOLTAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {INVERTER_VOLTAGE_LABELS[option]}
                </option>
              ))}
            </Select>
          </FieldLabel>
          <p className="sm:col-span-2 text-xs text-ink-muted">
            Si alguno es «220 V», los clientes con vivienda de solo 110 V no podrán confirmar el pedido y verán el motivo.
          </p>
        </fieldset>
      ) : null}

      <FieldLabel htmlFor="prod-desc" label="Descripción y especificaciones">
        <Textarea
          id="prod-desc"
          placeholder="Detalles técnicos, eficiencia, voltaje o compatibilidad..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FieldLabel>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ink">
            Fotografías del equipo
          </span>
          <label className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border border-border-strong bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink hover:bg-border/40 cursor-pointer">
            <ImagePlus className="h-4 w-4 text-action" />
            <span>{isUploading ? "Subiendo..." : "Subir fotos"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={isUploading}
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>
        </div>

        {photos.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {photos.map((url) => (
              <div
                key={url}
                className="relative h-20 w-20 overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted"
              >
                <img
                  src={url}
                  alt="Vista previa de equipo"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(url)}
                  aria-label="Quitar fotografía"
                  className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white hover:bg-danger cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-muted">
            Opcional: si no subes foto, el catálogo mostrará el icono de la categoría.
          </p>
        )}
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-ink cursor-pointer">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="h-5 w-5 rounded border-border-strong accent-action cursor-pointer"
        />
        <span>Visible en el catálogo de clientes</span>
      </label>

      {error ? (
        <p
          className="rounded-[var(--radius-control)] bg-error-bg px-3 py-2 text-xs font-medium text-error-fg"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="confirm"
          isLoading={isSaving || isUploading}
        >
          <Save className="h-4 w-4" />
          <span>
            {isSaving
              ? "Guardando..."
              : editingProduct
                ? "Guardar cambios"
                : "Crear producto"}
          </span>
        </Button>
      </div>
    </form>
  );
}
