// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UserId, UserProfile } from "@/lib/data";

let mockUser: UserProfile | null = null;

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAuthStatus: () => ({
      isAuthenticated: mockUser !== null,
      isLoading: false,
    }),
    useCurrentUser: () => ({
      user: mockUser,
      isLoading: false,
    }),
    useGoogleAuth: () => ({
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
      flowError: null,
    }),
    usePasswordAuth: () => ({
      signInWithPassword: vi.fn(),
      signUpWithPassword: vi.fn(),
      signOut: vi.fn(),
    }),
    useCompleteProfile: () => vi.fn(),
  };
});

import { ProfilePage } from "./ProfilePage";

describe("ProfilePage ComerciArte SolarKit branding", () => {
  afterEach(() => {
    cleanup();
    mockUser = null;
  });

  it("renders ComerciArte SolarKit sign-in screen and real /brand/logo.svg when signed out", () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Tu cuenta ComerciArte SolarKit")).toBeTruthy();
    const logoImg = screen.getByRole("img", { name: "ComerciArte SolarKit" });
    expect(logoImg.getAttribute("src")).toBe("/brand/logo.svg");
  });

  it("renders ComerciArte SolarKit client fallback and C initial when user lacks name and email", () => {
    mockUser = {
      _id: "u_client" as UserId,
      _creationTime: 1,
      name: "",
      email: "",
      role: "client",
      profileCompleted: false,
    };

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Cliente ComerciArte SolarKit")).toBeTruthy();
    expect(screen.getByText("C")).toBeTruthy();
  });

  it("renders profile details and admin badge for a completed admin account", () => {
    mockUser = {
      _id: "u_admin" as UserId,
      _creationTime: 1,
      name: "Ana Torres",
      email: "ana@comerciarte.cu",
      phone: "+53 51234567",
      ci: "90010112345",
      address: "Calle 23 #456, Vedado",
      houseVoltage: "220",
      role: "admin",
      profileCompleted: true,
    };

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Ana Torres").length).toBeGreaterThan(0);
    expect(screen.getByText("Administrador")).toBeTruthy();
    expect(screen.getByText("Calle 23 #456, Vedado")).toBeTruthy();
  });
});
