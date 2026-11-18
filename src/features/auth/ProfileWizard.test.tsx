// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UserId, UserProfile } from "@/lib/data";

const completeProfileMock = vi.fn();

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useCompleteProfile: () => completeProfileMock,
  };
});

import { ProfileWizard } from "./ProfileWizard";

describe("ProfileWizard", () => {
  afterEach(() => {
    cleanup();
    completeProfileMock.mockReset();
  });

  it("guides user step-by-step from prefilled Google name -> phone -> CI and submits", async () => {
    const user: UserProfile = {
      _id: "user_1" as UserId,
      _creationTime: 1,
      name: "Ana Torres",
      email: "ana@example.com",
      role: "client",
      profileCompleted: false,
    };
    completeProfileMock.mockResolvedValue({ ...user, profileCompleted: true });
    const onCompleted = vi.fn();

    render(<ProfileWizard user={user} onCompleted={onCompleted} />);

    // Step 1: Name prefilled
    expect(screen.getByText("Paso 1 de 3")).toBeTruthy();
    const nameInput = screen.getByLabelText("Nombre y apellido") as HTMLInputElement;
    expect(nameInput.value).toBe("Ana Torres");

    fireEvent.click(screen.getByRole("button", { name: /Siguiente/i }));

    // Step 2: Phone validation
    expect(screen.getByText("Paso 2 de 3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Siguiente/i }));
    expect(
      screen.getByText(/Ingresa un teléfono válido/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Teléfono o WhatsApp"), {
      target: { value: "0981 555 222" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Siguiente/i }));

    // Step 3: CI validation & submit
    expect(screen.getByText("Paso 3 de 3")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Cédula de identidad/i), {
      target: { value: "4567890" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Guardar datos/i }));

    await waitFor(() => {
      expect(completeProfileMock).toHaveBeenCalledWith({
        name: "Ana Torres",
        phone: "0981 555 222",
        ci: "4567890",
      });
      expect(onCompleted).toHaveBeenCalledTimes(1);
    });
  });
});
