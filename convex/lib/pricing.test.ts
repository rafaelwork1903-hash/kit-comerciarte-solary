import { describe, expect, it } from "vitest";
import { calculateMontajeCost, calculateOrderTotals, roundCurrency } from "./pricing";

describe("pricing calculations", () => {
  it("rounds currency cleanly without floating-point drift", () => {
    expect(roundCurrency(19.99 * 3)).toBe(59.97);
    expect(roundCurrency(10.005)).toBe(10.01);
  });

  it("computes subtotal and total wattage without montaje", () => {
    const result = calculateOrderTotals({
      items: [
        { qty: 4, unitPrice: 165, wattage: 550 },
        { qty: 1, unitPrice: 780, wattage: 5000 },
        { qty: 2, unitPrice: 45, wattage: 0 },
      ],
      montaje: false,
      montajeSetting: { mode: "fijo", value: 150 },
    });

    expect(result).toEqual({
      subtotal: 1530,
      montajeCost: 0,
      total: 1530,
      totalWattage: 7200,
    });
  });

  it("applies fixed montaje fee when enabled", () => {
    const result = calculateOrderTotals({
      items: [{ qty: 2, unitPrice: 140, wattage: 450 }],
      montaje: true,
      montajeSetting: { mode: "fijo", value: 150 },
    });

    expect(result).toEqual({
      subtotal: 280,
      montajeCost: 150,
      total: 430,
      totalWattage: 900,
    });
  });

  it("applies percentage montaje fee rounded to 2 decimals", () => {
    const result = calculateOrderTotals({
      items: [{ qty: 3, unitPrice: 199.99, wattage: 500 }],
      montaje: true,
      montajeSetting: { mode: "porcentaje", value: 12.5 },
    });

    expect(result.subtotal).toBe(599.97);
    expect(result.montajeCost).toBe(75);
    expect(result.total).toBe(674.97);
    expect(result.totalWattage).toBe(1500);
  });

  it("returns zero montaje cost when setting is missing or subtotal is zero", () => {
    expect(calculateMontajeCost(500, true, null)).toBe(0);
    expect(calculateMontajeCost(0, true, { mode: "fijo", value: 150 })).toBe(0);
  });
});
