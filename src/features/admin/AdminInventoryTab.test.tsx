// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SYSTEM_CATEGORIES, type Product, type ProductId } from "@/lib/data";

let mockProducts: Product[] = [];

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAllProducts: () => ({ products: mockProducts, isLoading: false }),
    useCategories: () => ({ categories: SYSTEM_CATEGORIES, isLoading: false }),
    useToggleProductActive: () => vi.fn(),
    useRemoveProduct: () => vi.fn(),
    useCreateProduct: () => vi.fn(),
    useUpdateProduct: () => vi.fn(),
    useUploadProductPhoto: () => vi.fn(),
  };
});

import { AdminInventoryTab } from "./AdminInventoryTab";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: "prod_1" as ProductId,
    _creationTime: 1,
    name: "Panel 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 165,
    wholesalePrice: 145,
    stock: 12,
    description: "",
    photos: [],
    active: true,
    ...overrides,
  };
}

describe("AdminInventoryTab", () => {
  afterEach(() => {
    cleanup();
    mockProducts = [];
  });

  it("shows retail and wholesale prices and highlights legacy products missing wholesalePrice", () => {
    mockProducts = [
      makeProduct({
        _id: "prod_configured" as ProductId,
        name: "Panel Configurado",
        price: 165,
        wholesalePrice: 145,
      }),
      makeProduct({
        _id: "prod_legacy" as ProductId,
        name: "Inversor Legado",
        type: "inversor",
        price: 780,
        wholesalePrice: undefined,
      }),
    ];

    render(<AdminInventoryTab />);

    expect(screen.getByText("$165.00")).toBeTruthy();
    expect(screen.getByText("$145.00")).toBeTruthy();

    // Only the legacy product displays the warning badge & fallback indicator
    expect(screen.getAllByText("Sin precio mayorista")).toHaveLength(1);
    expect(screen.getByText("Sin definir (usa minorista)")).toBeTruthy();
  });
});
