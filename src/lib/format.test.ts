import { describe, expect, it } from "vitest";
import {
  formatAuthErrorMessage,
  formatCompactWattage,
  formatCurrency,
  formatWattage,
  getProductTypeLabel,
  getProductTypeSingular,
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

  it("resolves built-in and custom category labels", () => {
    expect(getProductTypeLabel("panel")).toBe("Paneles");
    expect(getProductTypeSingular("inversor")).toBe("Inversor");
    expect(getProductTypeLabel("Estructuras")).toBe("Estructuras");
    expect(getProductTypeSingular("Estructuras")).toBe("Estructuras");
  });

  it("maps technical Convex auth errors into clear Spanish user messages", () => {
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
  });
});
