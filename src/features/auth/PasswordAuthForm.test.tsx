// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const signInWithPasswordMock = vi.fn();
const signUpWithPasswordMock = vi.fn();

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    usePasswordAuth: () => ({
      signInWithPassword: signInWithPasswordMock,
      signUpWithPassword: signUpWithPasswordMock,
      signOut: vi.fn(),
    }),
  };
});

import { PasswordAuthForm } from "./PasswordAuthForm";

describe("PasswordAuthForm", () => {
  afterEach(() => {
    cleanup();
    signInWithPasswordMock.mockReset();
    signUpWithPasswordMock.mockReset();
  });

  it("renders sign-in form by default and toggles between signin and signup modes", () => {
    render(<PasswordAuthForm />);

    expect(screen.queryByLabelText(/Nombre completo/i)).toBeNull();
    expect(screen.getByLabelText(/Correo electrónico/i)).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ingresar a mi cuenta" })).toBeTruthy();

    // Switch to signup
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByLabelText(/Nombre completo/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Crear mi cuenta" })).toBeTruthy();

    // Switch back to signin
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(screen.queryByLabelText(/Nombre completo/i)).toBeNull();
  });

  it("toggles password visibility with accessible button", () => {
    render(<PasswordAuthForm />);

    const passwordInput = screen.getByLabelText("Contraseña") as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleButton = screen.getByRole("button", { name: "Ver contraseña" });
    fireEvent.click(toggleButton);
    expect(passwordInput.type).toBe("text");

    const hideButton = screen.getByRole("button", { name: "Ocultar contraseña" });
    fireEvent.click(hideButton);
    expect(passwordInput.type).toBe("password");
  });

  it("validates empty fields and short password on client side", async () => {
    render(<PasswordAuthForm />);

    const form = screen.getByRole("button", { name: "Ingresar a mi cuenta" }).closest("form")!;
    fireEvent.submit(form);
    expect(screen.getByText("Por favor ingresa tu correo y contraseña.")).toBeTruthy();
    expect(signInWithPasswordMock).not.toHaveBeenCalled();

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    const passwordInput = screen.getByLabelText("Contraseña");

    fireEvent.change(emailInput, { target: { value: "test@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "123" } });
    fireEvent.submit(form);

    expect(screen.getByText("La contraseña debe tener al menos 6 caracteres.")).toBeTruthy();
    expect(signInWithPasswordMock).not.toHaveBeenCalled();
  });

  it("submits sign-in with email and password and calls onSuccess callback", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ success: true });
    const onSuccess = vi.fn();

    render(<PasswordAuthForm onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: "admin@solarkit.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "admin123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Ingresar a mi cuenta" }));

    await waitFor(() => {
      expect(signInWithPasswordMock).toHaveBeenCalledWith({
        email: "admin@solarkit.com",
        password: "admin123456",
      });
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("submits sign-up in signup mode and displays backend errors if any", async () => {
    signUpWithPasswordMock.mockRejectedValueOnce(
      new Error("Ya existe una cuenta registrada con este correo electrónico.")
    );

    render(<PasswordAuthForm defaultMode="signup" />);

    fireEvent.change(screen.getByLabelText(/Nombre completo/i), {
      target: { value: "Carlos Solar" },
    });
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: "carlos@solarkit.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "segura123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Crear mi cuenta" }));

    await waitFor(() => {
      expect(signUpWithPasswordMock).toHaveBeenCalledWith({
        name: "Carlos Solar",
        email: "carlos@solarkit.com",
        password: "segura123",
      });
      expect(
        screen.getByText(
          "Ya existe una cuenta registrada con este correo electrónico. Cambia a «Iniciar sesión» para ingresar.",
        ),
      ).toBeTruthy();
    });
  });

  it("maps raw Convex INVALID_CREDENTIALS error into a clear, readable Spanish message", async () => {
    signInWithPasswordMock.mockRejectedValueOnce(
      new Error(
        '[CONVEX M(auth:signInWithPassword)] [Request ID: 999] Server Error Uncaught ConvexError: {"code":"INVALID_CREDENTIALS","message":"Correo o contraseña incorrectos"}',
      ),
    );

    render(<PasswordAuthForm />);

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: "admin@solarkit.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "claveerronea" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Ingresar a mi cuenta" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "El correo electrónico o la contraseña son incorrectos. Verifica tus datos e inténtalo de nuevo.",
        ),
      ).toBeTruthy();
    });
  });
});
