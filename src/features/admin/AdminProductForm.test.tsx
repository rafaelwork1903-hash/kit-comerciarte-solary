// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SYSTEM_CATEGORIES, type Product, type ProductId } from "@/lib/data";

const createProductMock = vi.fn();
const updateProductMock = vi.fn();

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useCategories: () => ({ categories: SYSTEM_CATEGORIES, isLoading: false }),
    useCreateProduct: () => createProductMock,
    useUpdateProduct: () => updateProductMock,
    useUploadProductPhoto: () => vi.fn(),
  };
});

import { AdminProductForm } from "./AdminProductForm";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: "prod_1" as ProductId,
    _creationTime: 1,
    name: "Panel 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 200,
    wholesalePrice: 180,
    stock: 10,
    description: "Monocristalino",
    photos: [],
    active: true,
    ...overrides,
  };
}

describe("AdminProductForm", () => {
  afterEach(() => {
    cleanup();
    createProductMock.mockReset();
    updateProductMock.mockReset();
  });

  it("blocks submission when wholesalePrice exceeds retail price and creates valid product", async () => {
    createProductMock.mockResolvedValueOnce(makeProduct());
    const onSaved = vi.fn();

    render(
      <AdminProductForm
        editingProduct={null}
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Nombre del equipo/i), {
      target: { value: "Panel 550W" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "JA Solar" },
    });
    fireEvent.change(screen.getByLabelText(/Precio minorista \(USD\)/i), {
      target: { value: "200" },
    });
    fireEvent.change(screen.getByLabelText(/Precio mayorista \/ Kit \(USD\)/i), {
      target: { value: "250" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Crear producto/i }));

    expect(
      screen.getByText(
        "El precio mayorista no puede ser mayor que el precio minorista.",
      ),
    ).toBeTruthy();
    expect(createProductMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Precio mayorista \/ Kit \(USD\)/i), {
      target: { value: "175" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Crear producto/i }));

    await waitFor(() => {
      expect(createProductMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Panel 550W",
          brand: "JA Solar",
          price: 200,
          wholesalePrice: 175,
        }),
      );
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
  });

  it("warns when editing a legacy product without wholesalePrice and saves updated wholesalePrice", async () => {
    updateProductMock.mockResolvedValueOnce(makeProduct({ wholesalePrice: 170 }));
    const legacyProduct = makeProduct({ wholesalePrice: undefined });
    const onSaved = vi.fn();

    render(
      <AdminProductForm
        editingProduct={legacyProduct}
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/Aún sin precio mayorista definido/i),
    ).toBeTruthy();

    const wholesaleInput = screen.getByLabelText(
      /Precio mayorista \/ Kit \(USD\)/i,
    ) as HTMLInputElement;
    expect(wholesaleInput.value).toBe("200");

    fireEvent.change(wholesaleInput, { target: { value: "170" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProductMock).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: "prod_1",
          price: 200,
          wholesalePrice: 170,
        }),
      );
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
  });
});
