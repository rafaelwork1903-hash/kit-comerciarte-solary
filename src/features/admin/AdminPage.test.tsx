// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SYSTEM_CATEGORIES, type UserId, type UserProfile } from "@/lib/data";

let mockUser: UserProfile | null = null;

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAuthStatus: () => ({
      isAuthenticated: mockUser !== null,
      isLoading: false,
    }),
    useCurrentUser: () => ({
      user: mockUser,
      isLoading: false,
    }),
    useAllOrders: () => ({ orders: [], isLoading: false }),
    useAllProducts: () => ({ products: [], isLoading: false }),
    useAllKitAccessoryRules: () => ({ rules: [], isLoading: false }),
    useCategories: () => ({ categories: SYSTEM_CATEGORIES, isLoading: false }),
    useUpdateOrderStatus: () => vi.fn(),
    useCancelOrder: () => vi.fn(),
    useRemoveOrder: () => vi.fn(),
    useToggleProductActive: () => vi.fn(),
    useRemoveProduct: () => vi.fn(),
    useCreateProduct: () => vi.fn(),
    useUpdateProduct: () => vi.fn(),
    useUploadProductPhoto: () => vi.fn(),
    useCreateKitAccessoryRule: () => vi.fn(),
    useUpdateKitAccessoryRule: () => vi.fn(),
    useToggleKitAccessoryRuleActive: () => vi.fn(),
    useRemoveKitAccessoryRule: () => vi.fn(),
  };
});

import { AdminPage } from "./AdminPage";

describe("AdminPage", () => {
  afterEach(() => {
    cleanup();
    mockUser = null;
  });

  it("renders only Pedidos and Inventario sections without obsolete Montaje tab", () => {
    mockUser = {
      _id: "admin_1" as UserId,
      _creationTime: 1,
      name: "Admin SolarKit",
      email: "admin@solarkit.bo",
      role: "admin",
      profileCompleted: true,
    };

    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/precios minoristas, mayoristas para Kits Solares y categorías/i),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Bandeja de pedidos/i }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Inventario/i })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Accesorios de kits/i }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Montaje/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Inventario/i }));
    expect(screen.getByRole("button", { name: /Nuevo equipo/i })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Accesorios de kits/i }),
    );
    expect(
      screen.getByRole("button", { name: /Nueva regla de accesorios/i }),
    ).toBeTruthy();
  });
});
