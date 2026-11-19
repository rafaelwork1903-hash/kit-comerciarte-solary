// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SYSTEM_CATEGORIES } from "@/lib/data";

const createCategoryMock = vi.fn();
const removeCategoryMock = vi.fn();

vi.mock("@/lib/data", async () => {
  const actual = await vi.importActual<typeof import("@/lib/data")>("@/lib/data");
  return {
    ...actual,
    useCreateCategory: () => createCategoryMock,
    useRemoveCategory: () => removeCategoryMock,
  };
});

import { AdminCategoryManager } from "./AdminCategoryManager";

describe("AdminCategoryManager", () => {
  afterEach(() => {
    cleanup();
    createCategoryMock.mockReset();
    removeCategoryMock.mockReset();
  });

  it("creates custom non-wattage categories and deletes unused custom categories", async () => {
    createCategoryMock.mockResolvedValueOnce({
      key: "Estructuras",
      label: "Estructuras",
      singular: "Estructuras",
      hasWattage: false,
      system: false,
    });
    removeCategoryMock.mockResolvedValueOnce(null);

    render(
      <AdminCategoryManager
        categories={[
          ...SYSTEM_CATEGORIES,
          {
            key: "Protecciones",
            label: "Protecciones",
            singular: "Protecciones",
            hasWattage: false,
            system: false,
          },
        ]}
        onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nueva categoría"), {
      target: { value: "Estructuras" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Crear categoría/i }));

    await waitFor(() => {
      expect(createCategoryMock).toHaveBeenCalledWith({
        label: "Estructuras",
        hasWattage: false,
      });
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Eliminar categoría Protecciones" }),
    );
    await waitFor(() => {
      expect(removeCategoryMock).toHaveBeenCalledWith("Protecciones");
    });
  });
});
