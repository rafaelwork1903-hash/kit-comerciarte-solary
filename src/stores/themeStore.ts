import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark" | "system";

export interface ThemeState {
  theme: Theme;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export function getSystemPreference(): "light" | "dark" {
  if (typeof window === "undefined" || !window.matchMedia) {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme === "system") {
    return getSystemPreference();
  }
  return theme;
}

export function applyThemeToDocument(resolved: "light" | "dark") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  if (resolved === "dark") {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute(
      "content",
      resolved === "dark" ? "#0b0f19" : "#ffffff",
    );
  }
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "system",
      resolvedTheme: resolveTheme("system"),
      setTheme: (theme: Theme) => {
        const resolved = resolveTheme(theme);
        applyThemeToDocument(resolved);
        set({ theme, resolvedTheme: resolved });
      },
      toggleTheme: () => {
        const currentResolved = get().resolvedTheme;
        const nextTheme: Theme = currentResolved === "dark" ? "light" : "dark";
        applyThemeToDocument(nextTheme);
        set({ theme: nextTheme, resolvedTheme: nextTheme });
      },
    }),
    {
      name: "solarkit-theme",
      onRehydrateStorage: () => (state) => {
        if (state) {
          const resolved = resolveTheme(state.theme);
          state.resolvedTheme = resolved;
          applyThemeToDocument(resolved);
        }
      },
    },
  ),
);

// Listener para cambios de tema a nivel de sistema operativo
if (typeof window !== "undefined" && window.matchMedia) {
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = () => {
    const currentTheme = useThemeStore.getState().theme;
    if (currentTheme === "system") {
      const resolved = getSystemPreference();
      useThemeStore.setState({ resolvedTheme: resolved });
      applyThemeToDocument(resolved);
    }
  };

  try {
    mediaQuery.addEventListener("change", handleSystemChange);
  } catch {
    // Fallback para navegadores antiguos
    mediaQuery.addListener?.(handleSystemChange);
  }
}
