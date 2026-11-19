// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { KitPricing, KitPricingConfig } from "@/lib/data";

let mockSetting: KitPricingConfig = {
  key: "kitPricing",
  montajeTiers: [{ maxPanels: 8, price: 200 }],
  montajeOverflowPrice: 350,
  discountMode: "porcentaje",
  discountValue: 10,
};
const updatePricingMock = vi.fn();

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useKitPricingSetting: () => ({
      setting: mockSetting,
      isLoading: false,
    }),
    useUpdateKitPricingSetting: () => updatePricingMock,
  };
});

import { AdminMontajeTab } from "./AdminMontajeTab";

describe("AdminMontajeTab", () => {
  afterEach(() => {
    cleanup();
    updatePricingMock.mockReset();
    mockSetting = {
      key: "kitPricing",
      montajeTiers: [{ maxPanels: 8, price: 200 }],
      montajeOverflowPrice: 350,
      discountMode: "porcentaje",
      discountValue: 10,
    };
  });

  it("configures panel ranges, fixed kit discount, saves and keeps confirmation banner visible on live re-render", async () => {
    updatePricingMock.mockImplementationOnce(async (input: KitPricing) => {
      mockSetting = { key: "kitPricing", ...input };
      return mockSetting;
    });

    const { rerender } = render(<AdminMontajeTab />);

    // Add a second panel range
    fireEvent.click(screen.getByRole("button", { name: /Agregar rango/i }));
    expect(screen.getByText(/Rango 2: Hasta cuántos paneles/i)).toBeTruthy();

    // Switch kit discount to fixed USD amount
    fireEvent.click(screen.getByLabelText(/Monto fijo \(\$\)/i));
    fireEvent.change(screen.getByLabelText(/Descuento fijo del kit/i), {
      target: { value: "125" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Guardar configuración/i }),
    );

    await waitFor(() => {
      expect(updatePricingMock).toHaveBeenCalledWith({
        montajeTiers: [
          { maxPanels: 8, price: 200 },
          { maxPanels: 12, price: 250 },
        ],
        montajeOverflowPrice: 350,
        discountMode: "fijo",
        discountValue: 125,
      });
    });

    // Simulate live Convex query refresh with the newly saved config
    rerender(<AdminMontajeTab />);
    expect(
      screen.getByText(/Configuración de montaje y descuentos de kit actualizada/i),
    ).toBeTruthy();
  });
});
