// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useThemeStore } from "@/stores/themeStore";
import { ThemeToggle } from "./ThemeToggle";

describe("ThemeToggle", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    useThemeStore.setState({ theme: "light", resolvedTheme: "light" });
  });

  it("renders light mode state with aria-label to switch to dark", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button", {
      name: "Cambiar a modo oscuro",
    });
    expect(button).toBeDefined();
    expect(button.getAttribute("title")).toContain("Modo claro activo");
  });

  it("toggles to dark mode on click and updates aria-label", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button", {
      name: "Cambiar a modo oscuro",
    });

    fireEvent.click(button);

    expect(useThemeStore.getState().resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    expect(button.getAttribute("aria-label")).toBe("Cambiar a modo claro");
    expect(button.getAttribute("title")).toContain("Modo oscuro activo");
  });

  it("toggles back to light mode on second click", () => {
    useThemeStore.setState({ theme: "dark", resolvedTheme: "dark" });
    document.documentElement.classList.add("dark");

    render(<ThemeToggle />);
    const button = screen.getByRole("button", {
      name: "Cambiar a modo claro",
    });

    fireEvent.click(button);

    expect(useThemeStore.getState().resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(button.getAttribute("aria-label")).toBe("Cambiar a modo oscuro");
  });
});
