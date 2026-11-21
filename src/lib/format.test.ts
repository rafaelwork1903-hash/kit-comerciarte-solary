import { describe, expect, it } from "vitest";
import { extractConvexErrorMessage, formatAuthErrorMessage } from "./errors";
import {
  formatCompactWattage,
  formatCurrency,
  formatInverterVoltage,
  formatLabelWithPercentage,
  formatPercentage,
  formatWattage,
  getProductTypeLabel,
  getProductTypeSingular,
} from "./format";

describe("format & error helpers", () => {
  it("formats USD currency and percentages cleanly", () => {
    expect(formatCurrency(0)).toBe("$0.00");
    expect(formatCurrency(165)).toBe("$165.00");
    expect(formatCurrency(1150.5)).toBe("$1,150.50");
    expect(formatPercentage(0)).toBe("0%");
    expect(formatPercentage(-5)).toBe("0%");
    expect(formatPercentage(Number.NaN)).toBe("0%");
    expect(formatPercentage(10)).toBe("10%");
    expect(formatPercentage(12.5)).toBe("12.5%");
    expect(formatLabelWithPercentage("Ahorro Kit Solar", 10)).toBe(
      "Ahorro Kit Solar (10%)",
    );
    expect(formatLabelWithPercentage("Ahorro Kit Solar", 0.001)).toBe(
      "Ahorro Kit Solar",
    );
  });

  it("formats wattages under and over 1kW cleanly", () => {
    expect(formatWattage(0)).toBe("0 W");
    expect(formatWattage(550)).toBe("550 W");
    expect(formatWattage(1100)).toBe("1,100 W (1.10 kW)");
    expect(formatWattage(5000)).toBe("5,000 W (5 kW)");
    expect(formatCompactWattage(0)).toBe("0 W");
    expect(formatCompactWattage(1100)).toBe("1,100 W");
  });

  it("resolves built-in and custom category labels and inverter voltages", () => {
    expect(getProductTypeLabel("panel")).toBe("Paneles");
    expect(getProductTypeSingular("inversor")).toBe("Inversor");
    expect(getProductTypeLabel("Estructuras")).toBe("Estructuras");
    expect(getProductTypeSingular("Estructuras")).toBe("Estructuras");

    expect(formatInverterVoltage(undefined, undefined)).toBeNull();
    expect(formatInverterVoltage("220", "220")).toBe("220 V");
    expect(formatInverterVoltage("220", "110")).toBe("Carga 220 V · Salida 110 V");
  });

  it("maps technical Convex auth and domain errors into clear Spanish user messages", () => {
    expect(
      formatAuthErrorMessage({
        data: {
          code: "INVALID_CREDENTIALS",
          message: "Correo o contraseña incorrectos",
        },
        message:
          '[CONVEX M(auth:signInWithPassword)] [Request ID: 123] Server Error Uncaught ConvexError: {"code":"INVALID_CREDENTIALS"}',
      }),
    ).toBe(
      "El correo electrónico o la contraseña son incorrectos. Verifica tus datos e inténtalo de nuevo.",
    );

    expect(
      formatAuthErrorMessage(
        new Error(
          '[Request ID: abc] Server Error Uncaught ConvexError: {"code":"EMAIL_TAKEN","message":"Ya existe una cuenta"}',
        ),
      ),
    ).toBe(
      "Ya existe una cuenta registrada con este correo electrónico. Cambia a «Iniciar sesión» para ingresar.",
    );

    expect(
      extractConvexErrorMessage(
        new Error(
          '[Request ID: def] Server Error Uncaught ConvexError: {"code":"VOLTAGE_INCOMPATIBLE","message":"Incompatible 220V"}',
        ),
      ),
    ).toBe("Incompatible 220V");
  });
});
