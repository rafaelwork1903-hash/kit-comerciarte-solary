// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Product, ProductId } from "@/lib/data";
import { useKitStore } from "@/stores/kitStore";

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useAuthStatus: () => ({ isAuthenticated: false, isLoading: false }),
    useCurrentUser: () => ({ user: null, isLoading: false }),
    useCreateOrder: () => vi.fn(),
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

import { KitSummaryPanel } from "./KitSummaryPanel";

describe("KitSummaryPanel", () => {
  beforeEach(() => {
    localStorage.clear();
    useKitStore.getState().clearKit();
  });

  afterEach(() => {
    cleanup();
  });

  it("displays accumulated wattage, updates totals when montaje is toggled", () => {
    const panel: Product = {
      _id: "p1" as ProductId,
      _creationTime: 1,
      name: "Panel Bifacial 450W",
      brand: "Longi",
      type: "panel",
      wattage: 450,
      price: 140,
      stock: 10,
      description: "Bifacial",
      photos: [],
      active: true,
    };

    useKitStore.getState().addProduct(panel);
    useKitStore.getState().setQuantity(panel._id, 2);

    render(
      <MemoryRouter>
        <KitSummaryPanel
          montajeSetting={{ key: "montaje", mode: "fijo", value: 150 }}
          isOnline={true}
          enqueueOrder={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("900 W")).toBeTruthy();
    expect(
      screen.getAllByText("$280.00", { selector: "dd" }),
    ).toHaveLength(2);

    fireEvent.click(screen.getByLabelText(/Incluir montaje e instalación/i));

    expect(screen.getByText("$150.00")).toBeTruthy();
    expect(screen.getByText("$430.00")).toBeTruthy();
  });
});
