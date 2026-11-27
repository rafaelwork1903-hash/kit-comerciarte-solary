import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  SYSTEM_CATEGORIES,
  type CategoryDefinition,
  type CreateKitAccessoryRuleInput,
  type CreateProductInput,
  type KitAccessoryRule,
  type KitAccessoryRuleId,
  type Product,
  type ProductId,
  type ProductType,
  type UpdateKitAccessoryRuleInput,
  type UpdateProductInput,
} from "./types";

/**
 * Subscribe to all product categories (system + custom admin categories).
 */
export function useCategories(): {
  categories: CategoryDefinition[];
  isLoading: boolean;
} {
  const categories = useQuery(api.products.listCategories, {});
  return {
    categories: categories ?? SYSTEM_CATEGORIES,
    isLoading: categories === undefined,
  };
}

/**
 * Create a new custom product category (admin only).
 */
export function useCreateCategory(): (input: {
  label: string;
  hasWattage: boolean;
}) => Promise<CategoryDefinition> {
  const create = useMutation(api.products.createCategory);
  return (input) => create(input);
}

/**
 * Remove a custom product category when unused (admin only).
 */
export function useRemoveCategory(): (label: string) => Promise<null> {
  const remove = useMutation(api.products.removeCategory);
  return (label) => remove({ label });
}

/**
 * Subscribe to active catalog products visible to shoppers.
 */
export function useActiveProducts(type?: ProductType): {
  products: Product[] | undefined;
  isLoading: boolean;
} {
  const products = useQuery(
    api.products.listActive,
    type ? { type } : {},
  );
  return {
    products,
    isLoading: products === undefined,
  };
}

/**
 * Subscribe to all inventory products for the admin CRUD panel.
 */
export function useAllProducts(
  type?: ProductType,
  enabled = true,
): {
  products: Product[] | undefined;
  isLoading: boolean;
} {
  const products = useQuery(
    api.products.listAll,
    enabled ? (type ? { type } : {}) : "skip",
  );
  return {
    products: enabled ? products : undefined,
    isLoading: enabled && products === undefined,
  };
}

/**
 * Subscribe to a single product by ID.
 */
export function useProductById(productId?: ProductId): {
  product: Product | null | undefined;
  isLoading: boolean;
} {
  const product = useQuery(
    api.products.getById,
    productId ? { productId } : "skip",
  );
  return {
    product,
    isLoading: Boolean(productId) && product === undefined,
  };
}

/**
 * Create a new inventory product (admin only).
 */
export function useCreateProduct(): (
  input: CreateProductInput,
) => Promise<Product | null> {
  const create = useMutation(api.products.create);
  return (input) => create(input);
}

/**
 * Update an existing inventory product (admin only).
 */
export function useUpdateProduct(): (
  input: UpdateProductInput,
) => Promise<Product | null> {
  const update = useMutation(api.products.update);
  return (input) => update(input);
}

/**
 * Toggle whether a product is active in the shopper catalog (admin only).
 */
export function useToggleProductActive(): (input: {
  productId: ProductId;
  active: boolean;
}) => Promise<Product | null> {
  const toggleActive = useMutation(api.products.toggleActive);
  return (input) => toggleActive(input);
}

/**
 * Remove a product permanently from inventory (admin only).
 */
export function useRemoveProduct(): (productId: ProductId) => Promise<null> {
  const remove = useMutation(api.products.remove);
  return (productId) => remove({ productId });
}

/**
 * Upload an image file to Convex Storage and return its public serving URL (admin only).
 */
export function useUploadProductPhoto(): (file: File) => Promise<string> {
  const generateUploadUrl = useMutation(api.products.generateUploadUrl);
  const getStorageUrl = useMutation(api.products.getStorageUrl);

  return async (file: File) => {
    const uploadUrl = await generateUploadUrl({});
    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    });

    if (!response.ok) {
      throw new Error("No se pudo subir la imagen al almacenamiento");
    }

    const payload = (await response.json()) as { storageId?: string };
    if (!payload.storageId) {
      throw new Error("Respuesta inválida al subir la imagen");
    }

    const publicUrl = await getStorageUrl({
      storageId: payload.storageId as Id<"_storage">,
    });
    if (!publicUrl) {
      throw new Error("No se pudo obtener la URL pública de la imagen");
    }

    return publicUrl;
  };
}

/**
 * Subscribe to active kit accessory rules for shoppers and offline catalog cache.
 */
export function useActiveKitAccessoryRules(): {
  rules: KitAccessoryRule[] | undefined;
  isLoading: boolean;
} {
  const rules = useQuery(api.products.listActiveKitAccessoryRules, {});
  return {
    rules,
    isLoading: rules === undefined,
  };
}

/**
 * Subscribe to all kit accessory rules (active and inactive) for the admin panel.
 */
export function useAllKitAccessoryRules(enabled = true): {
  rules: KitAccessoryRule[] | undefined;
  isLoading: boolean;
} {
  const rules = useQuery(
    api.products.listAllKitAccessoryRules,
    enabled ? {} : "skip",
  );
  return {
    rules: enabled ? rules : undefined,
    isLoading: enabled && rules === undefined,
  };
}

/**
 * Create a new kit accessory rule (admin only).
 */
export function useCreateKitAccessoryRule(): (
  input: CreateKitAccessoryRuleInput,
) => Promise<KitAccessoryRule | null> {
  const create = useMutation(api.products.createKitAccessoryRule);
  return (input) => create(input);
}

/**
 * Update an existing kit accessory rule (admin only).
 */
export function useUpdateKitAccessoryRule(): (
  input: UpdateKitAccessoryRuleInput,
) => Promise<KitAccessoryRule | null> {
  const update = useMutation(api.products.updateKitAccessoryRule);
  return (input) => update(input);
}

/**
 * Toggle whether a kit accessory rule is active (admin only).
 */
export function useToggleKitAccessoryRuleActive(): (input: {
  ruleId: KitAccessoryRuleId;
  active: boolean;
}) => Promise<KitAccessoryRule | null> {
  const toggleActive = useMutation(api.products.toggleKitAccessoryRuleActive);
  return (input) => toggleActive(input);
}

/**
 * Permanently remove a kit accessory rule (admin only).
 */
export function useRemoveKitAccessoryRule(): (
  ruleId: KitAccessoryRuleId,
) => Promise<null> {
  const remove = useMutation(api.products.removeKitAccessoryRule);
  return (ruleId) => remove({ ruleId });
}
