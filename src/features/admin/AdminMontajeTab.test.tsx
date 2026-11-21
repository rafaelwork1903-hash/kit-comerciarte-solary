// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { KitPricing, KitPricingConfig } from "@/lib/data";

let mockSetting: KitPricingConfig = {
  key: "kitPricing",
  montajeTiers: [{ maxPanels: 8, price: 200 }],
  montajeOverflowPrice: 350,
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
    };
  });

  it("configures panel ranges, displays automatic wholesale discount notice, saves and keeps confirmation banner visible on live re-render", async () => {
    updatePricingMock.mockImplementationOnce(async (input: KitPricing) => {
      mockSetting = { key: "kitPricing", ...input };
      return mockSetting;
    });

    const { rerender } = render(<AdminMontajeTab />);

    // Explains that kit discounts come automatically from wholesale prices and removes manual discount inputs
    expect(
      screen.getByText(/2\. Descuento automático por precios mayoristas/i),
    ).toBeTruthy();
    expect(screen.queryByLabelText(/Descuento/i)).toBeNull();

    // Add a second panel range
    fireEvent.click(screen.getByRole("button", { name: /Agregar rango/i }));
    expect(screen.getByText(/Rango 2: Hasta cuántos paneles/i)).toBeTruthy();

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
      });
    });

    // Simulate live Convex query refresh with the newly saved config
    rerender(<AdminMontajeTab />);
    expect(
      screen.getByText(/Configuración de montaje actualizada en tiempo real/i),
    ).toBeTruthy();
  });
});
