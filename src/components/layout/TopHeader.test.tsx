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

  it("renders official ComerciArte logo SVG and ComerciArte SolarKit brand title in TopHeader", () => {
    const { container } = render(
      <MemoryRouter>
        <TopHeader isOnline={true} pendingCount={2} />
      </MemoryRouter>,
    );

    expect(screen.getByText("ComerciArte SolarKit")).toBeTruthy();
    expect(
      container.querySelector('[data-logo-src="/brand/logo.svg"]'),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Admin$/i })).toBeNull();
  });

  it("shows Admin navigation link when signed-in user has admin role", () => {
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
        <TopHeader isOnline={true} pendingCount={0} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /^Admin$/i })).toBeTruthy();
    expect(screen.getByText("Rafael")).toBeTruthy();
  });

  it("renders full ComerciArte lockup SVG and default ComerciArte SolarKit title in AuthSection", () => {
    render(
      <MemoryRouter>
        <AuthSection />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("img", { name: /Logo de ComerciArte SolarKit/i }),
    ).toBeTruthy();
    expect(
      screen.getByText("Inicia sesión en ComerciArte SolarKit"),
    ).toBeTruthy();
  });
});
