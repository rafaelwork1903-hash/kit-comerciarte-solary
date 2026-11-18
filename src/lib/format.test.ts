import { describe, expect, it } from "vitest";
import {
  formatCompactWattage,
  formatCurrency,
  formatWattage,
} from "./format";

describe("format helpers", () => {
  it("formats USD currency cleanly with two decimals and thousands grouping", () => {
    expect(formatCurrency(0)).toBe("$0.00");
    expect(formatCurrency(165)).toBe("$165.00");
    expect(formatCurrency(1150.5)).toBe("$1,150.50");
  });

  it("formats wattages under and over 1kW cleanly", () => {
    expect(formatWattage(0)).toBe("0 W");
    expect(formatWattage(550)).toBe("550 W");
    expect(formatWattage(1100)).toBe("1,100 W (1.10 kW)");
    expect(formatWattage(5000)).toBe("5,000 W (5 kW)");
    expect(formatCompactWattage(0)).toBe("0 W");
    expect(formatCompactWattage(1100)).toBe("1,100 W");
  });
});
