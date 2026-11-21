// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Product, ProductId } from "@/lib/data";
import { ProductCard } from "./ProductCard";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: "prod_1" as ProductId,
    _creationTime: 1,
    name: "Panel Monocristalino 550W",
    brand: "JA Solar",
    type: "panel",
    wattage: 550,
    price: 165,
    stock: 3,
    description: "Módulo PERC de alta eficiencia para techo inclinado.",
    photos: [],
    active: true,
    ...overrides,
  };
}

describe("ProductCard", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders specs, stock badge, expandable description, never displays wholesalePrice, and triggers onAdd", () => {
    const product = makeProduct({ price: 165, wholesalePrice: 145 });
    const onAdd = vi.fn();
    const onSetQuantity = vi.fn();

    render(
      <ProductCard
        product={product}
        qtyInKit={0}
        onAdd={onAdd}
        onSetQuantity={onSetQuantity}
      />,
    );

    expect(screen.getByText("Panel Monocristalino 550W")).toBeTruthy();
    expect(screen.getByText("Últimas 3")).toBeTruthy();
    expect(screen.getByText("550 W")).toBeTruthy();
    expect(screen.getByText("$165.00")).toBeTruthy();
    expect(screen.queryByText(/\$145\.00/)).toBeNull();

    fireEvent.click(screen.getByText("Ver especificaciones"));
    expect(
      screen.getByText("Módulo PERC de alta eficiencia para techo inclinado."),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Agregar/i }));
    expect(onAdd).toHaveBeenCalledWith(product);
  });

  it("renders stepper capped at stock when already in kit, and disables out-of-stock", () => {
    const product = makeProduct({ stock: 2 });
    const onAdd = vi.fn();
    const onSetQuantity = vi.fn();

    const { rerender } = render(
      <ProductCard
        product={product}
        qtyInKit={2}
        onAdd={onAdd}
        onSetQuantity={onSetQuantity}
      />,
    );

    const plusBtn = screen.getByRole("button", { name: /Sumar uno/i });
    expect((plusBtn as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Restar uno/i }));
    expect(onSetQuantity).toHaveBeenCalledWith(1);

    rerender(
      <ProductCard
        product={makeProduct({ stock: 0 })}
        qtyInKit={0}
        onAdd={onAdd}
        onSetQuantity={onSetQuantity}
      />,
    );

    expect(screen.getByText("Agotado")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: /Sin stock/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
