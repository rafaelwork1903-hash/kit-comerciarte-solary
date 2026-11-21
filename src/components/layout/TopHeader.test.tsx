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
  };
});

import { AuthSection } from "@/features/auth/AuthSection";
import { TopHeader } from "./TopHeader";

describe("ComerciArte SolarKit branding in TopHeader & AuthSection", () => {
  afterEach(() => {
    cleanup();
    mockUser = null;
  });

  it("renders real /icons/icon.svg emblem, brand title, and pending orders badge in TopHeader", () => {
    const { container } = render(
      <MemoryRouter>
        <TopHeader isOnline={true} pendingCount={2} />
      </MemoryRouter>,
    );

    expect(screen.getByText("ComerciArte SolarKit")).toBeTruthy();
    const emblemImg = container.querySelector('img[src="/icons/icon.svg"]');
    expect(emblemImg).toBeTruthy();
    expect(emblemImg?.getAttribute("aria-hidden")).toBe("true");
    expect(emblemImg?.getAttribute("alt")).toBe("");
    expect(
      screen.getByRole("link", { name: "Mis pedidos (2 pendientes)" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Mi cuenta" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Admin$/i })).toBeNull();
  });

  it("renders accessible Admin and Account links when signed-in user has admin role", () => {
    mockUser = {
      _id: "u_admin" as UserId,
      _creationTime: 1,
      name: "Rafael Admin",
      email: "rafael@example.com",
      role: "admin",
      profileCompleted: true,
    };

    render(
      <MemoryRouter>
        <TopHeader isOnline={false} pendingCount={0} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /^Admin$/i })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Mi cuenta (Rafael Admin)" }),
    ).toBeTruthy();
    expect(screen.getByText("Rafael")).toBeTruthy();
    expect(screen.getByText("Sin conexión")).toBeTruthy();
  });

  it("renders real /brand/logo.svg lockup and default ComerciArte SolarKit title in AuthSection", () => {
    render(
      <MemoryRouter>
        <AuthSection />
      </MemoryRouter>,
    );

    const logoImg = screen.getByRole("img", { name: "ComerciArte SolarKit" });
    expect(logoImg.getAttribute("src")).toBe("/brand/logo.svg");
    expect(
      screen.getByText("Inicia sesión en ComerciArte SolarKit"),
    ).toBeTruthy();
  });
});
