// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  Product,
  ProductId,
  UserId,
  UserProfile,
} from "@/lib/data";

let mockUser: UserProfile | null = null;
const createOrderMock = vi.fn();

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
    useCreateOrder: () => createOrderMock,
    useCompleteProfile: () => vi.fn(),
  };
});

import { CheckoutSection } from "./CheckoutSection";

function makeProduct(overrides: Partial<Product>): Product {
  return {
    _id: "prod_inv" as ProductId,
    _creationTime: 1,
    name: "Inversor Growatt 5kW",
    brand: "Growatt",
    type: "inversor",
    wattage: 5000,
    price: 780,
    stock: 4,
    description: "",
    photos: [],
    active: true,
    inputVoltage: "220",
    outputVoltage: "220",
    ...overrides,
  };
}

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    _id: "user_1" as UserId,
    _creationTime: 1,
    name: "Carlos Ruiz",
    email: "carlos@example.com",
    phone: "+5355001122",
    ci: "90010112345",
    address: "Calle 23 #456",
    houseVoltage: "110",
    role: "client",
    profileCompleted: true,
    ...overrides,
  };
}

describe("CheckoutSection voltage compatibility and profile checks", () => {
  afterEach(() => {
    cleanup();
    mockUser = null;
    createOrderMock.mockReset();
  });

  it("blocks confirmation and explains why when a 110V home orders a 220V inverter", () => {
    mockUser = makeUser({ houseVoltage: "110" });
    const inverter = makeProduct({ inputVoltage: "220", outputVoltage: "110" });

    render(
      <MemoryRouter>
        <CheckoutSection
          items={[{ product: inverter, qty: 1 }]}
          montaje={false}
          garantia={false}
          isOnline={true}
          enqueueOrder={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Inversor incompatible con tu vivienda")).toBeTruthy();
    expect(
      screen.getByText(/requiere una entrada de 220 V para cargar las baterías/i),
    ).toBeTruthy();

    const confirmBtn = screen.getByRole("button", {
      name: /Inversor 220 V incompatible con 110 V/i,
    }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.click(confirmBtn);
    expect(createOrderMock).not.toHaveBeenCalled();
  });

  it("allows confirmation when the home has 220V and forwards montaje and garantia", async () => {
    mockUser = makeUser({ houseVoltage: "220" });
    createOrderMock.mockResolvedValueOnce({ _id: "order_ok" });

    const items = [
      {
        product: makeProduct({
          _id: "p1" as ProductId,
          name: "Panel 550W",
          type: "panel",
          wattage: 550,
          price: 150,
          wholesalePrice: 135,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 4,
      },
      { product: makeProduct({ price: 700, wholesalePrice: 630 }), qty: 1 },
      {
        product: makeProduct({
          _id: "b1" as ProductId,
          name: "Batería 48V",
          type: "bateria",
          wattage: 4800,
          price: 1000,
          wholesalePrice: 900,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 1,
      },
      {
        product: makeProduct({
          _id: "acc1" as ProductId,
          name: "Kit Breakers y Estructura",
          type: "accesorio",
          wattage: 0,
          price: 100,
          wholesalePrice: 90,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 1,
      },
    ];

    render(
      <MemoryRouter>
        <CheckoutSection
          items={items}
          montaje={true}
          garantia={true}
          isOnline={true}
          enqueueOrder={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText("Inversor incompatible con tu vivienda")).toBeNull();

    const confirmBtn = screen.getByRole("button", {
      name: /Confirmar pedido · \$2,426\.76/i,
    }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(createOrderMock).toHaveBeenCalledWith(
        expect.objectContaining({
          montaje: true,
          garantia: true,
        }),
      );
    });

    expect(
      screen.getByText(/Ahorro Kit Solar \(10%\): -\$240\.00/i),
    ).toBeTruthy();

    const invoiceLink = screen.getByRole("link", {
      name: /Ver factura \/ PDF/i,
    });
    expect(invoiceLink.getAttribute("href")).toBe("/pedidos/order_ok");
  });

  it("enqueues offline kit order with 7% montaje and 5% warranty calculated locally", async () => {
    mockUser = makeUser({ houseVoltage: "220" });
    const enqueueOrderMock = vi.fn().mockResolvedValueOnce({});

    const items = [
      {
        product: makeProduct({
          _id: "p1" as ProductId,
          name: "Panel 550W",
          type: "panel",
          wattage: 550,
          price: 150,
          wholesalePrice: 135,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 4,
      },
      { product: makeProduct({ price: 700, wholesalePrice: 630 }), qty: 1 },
      {
        product: makeProduct({
          _id: "b1" as ProductId,
          name: "Batería 48V",
          type: "bateria",
          wattage: 4800,
          price: 1000,
          wholesalePrice: 900,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 1,
      },
      {
        product: makeProduct({
          _id: "acc1" as ProductId,
          name: "Kit Breakers y Estructura",
          type: "accesorio",
          wattage: 0,
          price: 100,
          wholesalePrice: 90,
          inputVoltage: undefined,
          outputVoltage: undefined,
        }),
        qty: 1,
      },
    ];

    render(
      <MemoryRouter>
        <CheckoutSection
          items={items}
          montaje={true}
          garantia={true}
          isOnline={false}
          enqueueOrder={enqueueOrderMock}
        />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /Guardar pedido sin conexión · \$2,426\.76/i,
      }),
    );

    await waitFor(() => {
      expect(enqueueOrderMock).toHaveBeenCalledWith(
        expect.objectContaining({
          isKit: true,
          subtotal: 2400,
          discount: 240,
          discountPercentage: 10,
          montaje: true,
          montajeCost: 151.2,
          garantia: true,
          garantiaCost: 115.56,
          total: 2426.76,
        }),
      );
    });

    expect(
      screen.queryByRole("link", { name: /Ver factura \/ PDF/i }),
    ).toBeNull();
  });

  it("prompts profile wizard when address or houseVoltage is missing on a legacy user", () => {
    mockUser = makeUser({ address: undefined, houseVoltage: undefined });

    render(
      <MemoryRouter>
        <CheckoutSection
          items={[{ product: makeProduct({}), qty: 1 }]}
          montaje={false}
          garantia={false}
          isOnline={true}
          enqueueOrder={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Paso 4 de 4")).toBeTruthy();
    expect(screen.getByLabelText(/Dirección de tu vivienda/i)).toBeTruthy();
  });
});
