// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AdminOrder,
  Order,
  OrderId,
  ProductId,
  UserId,
  UserProfile,
} from "@/lib/data";

const savedPdfCalls: Array<{
  fileName: string;
  header: string;
  size: number;
  rawText: string;
}> = [];

vi.mock("jspdf", async () => {
  const actual = await vi.importActual<typeof import("jspdf")>("jspdf");
  function TrackedJsPDF(
    ...args: ConstructorParameters<typeof actual.jsPDF>
  ) {
    const doc = new actual.jsPDF(...args);
    doc.save = ((
      filename?: string,
      options?: { returnPromise?: boolean },
    ) => {
      const rawOutput = doc.output();
      savedPdfCalls.push({
        fileName: filename ?? "",
        header: rawOutput.slice(0, 5),
        size: rawOutput.length,
        rawText: rawOutput,
      });
      if (options?.returnPromise) {
        return Promise.resolve();
      }
      return doc;
    }) as typeof doc.save;
    return doc;
  }
  return {
    ...actual,
    jsPDF: TrackedJsPDF,
  };
});

let mockIsAuthenticated = true;
let mockUser: UserProfile | null = null;
let mockLiveOrder: AdminOrder | null | undefined = undefined;
let mockIsOrderLoading = false;

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>(
    "@/lib/data",
  );
  return {
    ...actual,
    useAuthStatus: () => ({
      isAuthenticated: mockIsAuthenticated,
      isLoading: false,
    }),
    useCurrentUser: () => ({
      user: mockUser,
      isLoading: false,
    }),
    useOrderById: (_orderId: string | undefined, enabled = true) => ({
      order: enabled ? mockLiveOrder : undefined,
      isLoading: enabled && mockIsOrderLoading,
    }),
  };
});

import {
  buildOrderInvoiceModel,
  formatInvoiceNumber,
} from "./invoice";
import { OrderDetailPage } from "./OrderDetailPage";

function makeSampleAdminOrder(
  overrides: Partial<AdminOrder> = {},
): AdminOrder {
  return {
    _id: "ord_kit_9f8e7d" as OrderId,
    _creationTime: 1_763_400_000_000,
    userId: "user_1" as UserId,
    items: [
      {
        productId: "p1" as ProductId,
        name: "Panel Bifacial 550W",
        qty: 4,
        unitPrice: 150,
        type: "panel",
        wattage: 550,
      },
      {
        productId: "i1" as ProductId,
        name: "Inversor Híbrido 5kW",
        qty: 1,
        unitPrice: 700,
        type: "inversor",
        wattage: 5000,
      },
      {
        productId: "b1" as ProductId,
        name: "Batería LiFePO4 48V",
        qty: 1,
        unitPrice: 1000,
        type: "bateria",
        wattage: 4800,
      },
      {
        productId: "a1" as ProductId,
        name: "Kit Protecciones DC",
        qty: 1,
        unitPrice: 100,
        type: "accesorio",
        wattage: 0,
      },
    ],
    isKit: true,
    subtotal: 2400,
    discount: 240,
    discountPercentage: 10,
    montaje: true,
    montajeCost: 151.2,
    garantia: true,
    garantiaCost: 115.56,
    total: 2426.76,
    status: "pendiente",
    createdAt: 1_763_400_000_000,
    deliveryAddress: "Av. Libertad #88",
    houseVoltage: "220",
    customer: {
      name: "Elena Solar",
      email: "elena@example.com",
      phone: "+5355112233",
      ci: "85010112345",
      address: "Av. Libertad #88",
      houseVoltage: "220",
    },
    ...overrides,
  };
}

function renderDetailRoute(
  initialEntry:
    | string
    | { pathname: string; state?: Record<string, unknown> },
  isOnline = true,
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/pedidos/:orderId"
          element={<OrderDetailPage isOnline={isOnline} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("invoice model and OrderDetailPage", () => {
  beforeEach(() => {
    mockIsAuthenticated = true;
    mockUser = {
      _id: "user_1" as UserId,
      _creationTime: 1,
      name: "Elena Solar",
      email: "elena@example.com",
      phone: "+5355112233",
      ci: "85010112345",
      address: "Av. Libertad #88",
      houseVoltage: "220",
      role: "client",
      profileCompleted: true,
    };
    mockLiveOrder = undefined;
    mockIsOrderLoading = false;
  });

  afterEach(() => {
    cleanup();
    savedPdfCalls.length = 0;
    vi.restoreAllMocks();
  });

  it("builds deterministic invoice model for current 7% kit orders vs historical flat-fee orders", () => {
    const kitOrder = makeSampleAdminOrder();
    expect(formatInvoiceNumber(kitOrder._id, kitOrder.createdAt)).toBe(
      "SK-2025-9F8E7D",
    );

    const model = buildOrderInvoiceModel(kitOrder);
    expect(model.fileName).toBe("Factura-SK-2025-9F8E7D.pdf");
    expect(model.hasAccessories).toBe(true);
    expect(model.totals).toEqual({
      subtotalLabel: "Subtotal precios minoristas",
      subtotalAmount: "$2,400.00",
      hasDiscount: true,
      discountLabel: "Descuento Kit Solar (10%)",
      discountAmount: "-$240.00",
      netEquipmentAmount: "$2,160.00",
      hasMontaje: true,
      montajeLabel: "Montaje profesional incluido (7%)",
      montajeAmount: "$151.20",
      hasGarantia: true,
      garantiaLabel: "Garantía extendida del kit (5%)",
      garantiaAmount: "$115.56",
      totalAmount: "$2,426.76",
    });

    const historicalOrder = makeSampleAdminOrder({
      montajeCost: 200,
      garantia: false,
      garantiaCost: 0,
      total: 2360,
    });
    const historicalModel = buildOrderInvoiceModel(historicalOrder);
    expect(historicalModel.totals.montajeLabel).toBe(
      "Montaje profesional incluido",
    );
    expect(historicalModel.totals.montajeAmount).toBe("$200.00");
    expect(historicalModel.totals.hasGarantia).toBe(false);
  });

  it("renders full invoice details, triggers browser print with suggested title, and exports A4 PDF via jsPDF", async () => {
    mockLiveOrder = makeSampleAdminOrder();

    const printSpy = vi
      .spyOn(window, "print")
      .mockImplementation(() => undefined);

    document.title = "ComerciArte SolarKit";
    const { container } = renderDetailRoute("/pedidos/ord_kit_9f8e7d");

    // Brand logo asset, folio, customer details, equipment table & breakdown
    const logoImg = container.querySelector('img[src="/brand/logo.svg"]');
    expect(logoImg).not.toBeNull();
    expect(screen.getByText("Factura")).toBeTruthy();
    expect(screen.getByText("Accesorios incluidos")).toBeTruthy();
    expect(screen.getByText("N.° SK-2025-9F8E7D")).toBeTruthy();
    expect(screen.getByText("Elena Solar")).toBeTruthy();
    expect(screen.getByText("Av. Libertad #88")).toBeTruthy();
    expect(screen.getByText(/Posee 220 V/)).toBeTruthy();
    expect(screen.getAllByText("Panel Bifacial 550W")).toHaveLength(2);
    expect(screen.getByText("Descuento Kit Solar (10%)")).toBeTruthy();
    expect(screen.getByText("-$240.00")).toBeTruthy();
    expect(screen.getByText("$2,160.00")).toBeTruthy();
    expect(screen.getByText("Montaje profesional incluido (7%)")).toBeTruthy();
    expect(screen.getByText("$151.20")).toBeTruthy();
    expect(screen.getByText("Garantía extendida del kit (5%)")).toBeTruthy();
    expect(screen.getByText("$115.56")).toBeTruthy();
    expect(screen.getByText("$2,426.76")).toBeTruthy();

    // 1. Print action temporarily renames document.title and restores it on afterprint
    fireEvent.click(screen.getByRole("button", { name: /Imprimir factura/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(document.title).toBe("Factura-SK-2025-9F8E7D");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("ComerciArte SolarKit");

    // 2. Export PDF action runs real jsPDF generation and downloads Factura-SK-2025-9F8E7D.pdf
    fireEvent.click(screen.getByRole("button", { name: /Exportar PDF/i }));
    await waitFor(
      () => {
        expect(savedPdfCalls).toHaveLength(1);
        expect(savedPdfCalls[0]?.fileName).toBe("Factura-SK-2025-9F8E7D.pdf");
        expect(savedPdfCalls[0]?.header).toBe("%PDF-");
        expect(savedPdfCalls[0]?.size).toBeGreaterThan(1000);
        expect(savedPdfCalls[0]?.rawText).toContain("Accesorios incluidos");
      },
      { timeout: 2500 },
    );
  });

  it("hydrates from router state when offline and adapts back navigation for admin vs client", () => {
    const plainOrder: Order = {
      _id: "ord_offline_view" as OrderId,
      _creationTime: 1_763_400_000_000,
      userId: "user_1" as UserId,
      items: [
        {
          productId: "p1" as ProductId,
          name: "Panel 450W",
          qty: 2,
          unitPrice: 140,
          type: "panel",
          wattage: 450,
        },
      ],
      isKit: false,
      subtotal: 280,
      discount: 0,
      montaje: false,
      montajeCost: 0,
      total: 280,
      status: "cancelado",
      cancelledAt: 1_763_401_000_000,
      createdAt: 1_763_400_000_000,
      deliveryAddress: "Av. Libertad #88",
      houseVoltage: "220",
    };

    renderDetailRoute(
      {
        pathname: "/pedidos/ord_offline_view",
        state: { from: "/admin", fallbackOrder: plainOrder },
      },
      false,
    );

    expect(screen.getByText("Elena Solar")).toBeTruthy();
    expect(screen.getByText(/Pedido cancelado el/i)).toBeTruthy();
    const backLink = screen.getByRole("link", {
      name: /Volver a administración/i,
    });
    expect(backLink.getAttribute("href")).toBe("/admin");
  });

  it("shows unavailable state when order does not exist or caller is unauthorized", () => {
    mockLiveOrder = null;

    renderDetailRoute("/pedidos/ord_missing");

    expect(screen.getByText("Pedido no disponible")).toBeTruthy();
    const backLink = screen.getByRole("link", {
      name: /Volver a mis pedidos/i,
    });
    expect(backLink.getAttribute("href")).toBe("/pedidos");
  });
});
