import { describe, expect, it } from "vitest";
import {
  buildVoltageConflictMessage,
  calculateKitDiscount,
  calculateMontajeCost,
  calculateOrderTotals,
  findVoltageConflicts,
  isKitComposition,
  roundCurrency,
  type KitPricing,
} from "./pricing";

const samplePricing: KitPricing = {
  montajeTiers: [
    { maxPanels: 4, price: 120 },
    { maxPanels: 8, price: 200 },
  ],
  montajeOverflowPrice: 350,
  discountMode: "porcentaje",
  discountValue: 10,
};

describe("pricing, kit detection and voltage compatibility", () => {
  it("rounds currency cleanly without floating-point drift", () => {
    expect(roundCurrency(19.99 * 3)).toBe(59.97);
    expect(roundCurrency(10.005)).toBe(10.01);
  });

  it("detects a solar kit only when panel, inversor and bateria are all present", () => {
    expect(
      isKitComposition([
        { type: "panel", qty: 4 },
        { type: "inversor", qty: 1 },
      ]),
    ).toBe(false);

    expect(
      isKitComposition([
        { type: "panel", qty: 4 },
        { type: "inversor", qty: 1 },
        { type: "bateria", qty: 1 },
      ]),
    ).toBe(true);
  });

  it("calculates montaje cost from panel quantity tiers and overflow price", () => {
    expect(calculateMontajeCost(3, samplePricing)).toBe(120);
    expect(calculateMontajeCost(6, samplePricing)).toBe(200);
    expect(calculateMontajeCost(8, samplePricing)).toBe(200);
    expect(calculateMontajeCost(10, samplePricing)).toBe(350);
    expect(calculateMontajeCost(0, samplePricing)).toBe(0);
    expect(calculateMontajeCost(4, null)).toBe(0);
  });

  it("ignores montaje, discount and warranty when the order is not a full kit", () => {
    const result = calculateOrderTotals({
      items: [
        { type: "panel", qty: 4, unitPrice: 150, wattage: 550 },
        { type: "inversor", qty: 1, unitPrice: 600, wattage: 5000 },
      ],
      montaje: true,
      garantia: true,
      pricing: samplePricing,
    });

    expect(result).toEqual({
      subtotal: 1200,
      discount: 0,
      montajeCost: 0,
      garantiaCost: 0,
      total: 1200,
      isKit: false,
      panelCount: 4,
      montajeApplied: false,
      garantiaApplied: false,
    });
  });

  it("applies kit discount, panel-tiered montaje and 5% warranty on kits", () => {
    // 6 panels ($900) + 1 inverter ($700) + 1 battery ($1000) = $2600 subtotal
    // 10% kit discount = $260 -> $2340 net equipment
    // 6 panels falls in maxPanels=8 tier -> $200 montaje -> $2540 before warranty
    // 5% warranty on $2540 = $127 -> total $2667
    const result = calculateOrderTotals({
      items: [
        { type: "panel", qty: 6, unitPrice: 150, wattage: 550 },
        { type: "inversor", qty: 1, unitPrice: 700, wattage: 5000 },
        { type: "bateria", qty: 1, unitPrice: 1000, wattage: 4800 },
      ],
      montaje: true,
      garantia: true,
      pricing: samplePricing,
    });

    expect(result).toEqual({
      subtotal: 2600,
      discount: 260,
      montajeCost: 200,
      garantiaCost: 127,
      total: 2667,
      isKit: true,
      panelCount: 6,
      montajeApplied: true,
      garantiaApplied: true,
    });
  });

  it("does not enable warranty if montaje is not selected even on a kit", () => {
    const fixedDiscountPricing: KitPricing = {
      ...samplePricing,
      discountMode: "fijo",
      discountValue: 150,
    };

    const result = calculateOrderTotals({
      items: [
        { type: "panel", qty: 2, unitPrice: 150 },
        { type: "inversor", qty: 1, unitPrice: 500 },
        { type: "bateria", qty: 1, unitPrice: 800 },
      ],
      montaje: false,
      garantia: true,
      pricing: fixedDiscountPricing,
    });

    expect(result.isKit).toBe(true);
    expect(result.subtotal).toBe(1600);
    expect(result.discount).toBe(150);
    expect(result.montajeCost).toBe(0);
    expect(result.garantiaCost).toBe(0);
    expect(result.garantiaApplied).toBe(false);
    expect(result.total).toBe(1450);
    expect(calculateKitDiscount(100, fixedDiscountPricing)).toBe(100);
  });

  it("blocks 220V-only inverters on 110V homes with specific input/output reasons", () => {
    const both220 = {
      name: "Inversor Growatt 5kW 220V",
      type: "inversor",
      inputVoltage: "220" as const,
      outputVoltage: "220" as const,
    };
    const inputOnly220 = {
      name: "Inversor Carga 220V",
      type: "inversor",
      inputVoltage: "220" as const,
      outputVoltage: "110" as const,
    };
    const outputOnly220 = {
      name: "Inversor Salida 220V",
      type: "inversor",
      inputVoltage: "dual" as const,
      outputVoltage: "220" as const,
    };
    const safe110 = {
      name: "Inversor 3kW 110V",
      type: "inversor",
      inputVoltage: "110" as const,
      outputVoltage: "110" as const,
    };
    const dual = {
      name: "Inversor Dual 110/220V",
      type: "inversor",
      inputVoltage: "dual" as const,
      outputVoltage: "dual" as const,
    };

    const conflictsBoth = findVoltageConflicts([both220, safe110, dual], "110");
    expect(conflictsBoth).toEqual([
      {
        name: "Inversor Growatt 5kW 220V",
        needs220Input: true,
        needs220Output: true,
      },
    ]);
    expect(buildVoltageConflictMessage(conflictsBoth)).toContain(
      "tanto para cargar las baterías como para suministrar corriente",
    );

    const conflictsInputOnly = findVoltageConflicts([inputOnly220], "110");
    expect(buildVoltageConflictMessage(conflictsInputOnly)).toContain(
      "entrada de 220 V para cargar las baterías",
    );

    const conflictsOutputOnly = findVoltageConflicts([outputOnly220], "110");
    expect(buildVoltageConflictMessage(conflictsOutputOnly)).toContain(
      "suministra corriente únicamente en 220 V",
    );

    expect(
      findVoltageConflicts(
        [both220, inputOnly220, outputOnly220, safe110, dual],
        "220",
      ),
    ).toEqual([]);
  });
});
