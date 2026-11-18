import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/stores/themeStore";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useThemeStore();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={
        isDark
          ? "Modo oscuro activo · Cambiar a modo claro"
          : "Modo claro activo · Cambiar a modo oscuro"
      }
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-ink-muted hover:border-border-strong hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun className="h-4.5 w-4.5 text-warning-fg" strokeWidth={2} />
      ) : (
        <Moon className="h-4.5 w-4.5 text-ink-muted" strokeWidth={2} />
      )}
    </button>
  );
}
