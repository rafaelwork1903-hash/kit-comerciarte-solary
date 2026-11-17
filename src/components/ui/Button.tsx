import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "confirm"
  | "secondary"
  | "ghost"
  | "danger"
  | "dangerOutline";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-action text-white hover:bg-action-hover border border-transparent",
  confirm:
    "bg-confirm text-white hover:bg-confirm-hover border border-transparent",
  secondary:
    "bg-surface text-ink border border-border-strong hover:bg-surface-muted",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-muted border border-transparent",
  danger:
    "bg-danger text-white hover:bg-danger-hover border border-transparent",
  dangerOutline:
    "bg-surface text-error-fg border border-error-fg/30 hover:bg-error-bg",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 sm:min-h-10 px-3 py-1.5 text-sm rounded-[var(--radius-control)]",
  md: "min-h-11 px-4 py-2.5 text-sm rounded-[var(--radius-control)]",
  lg: "min-h-12 px-5 py-3 text-base rounded-[var(--radius-control)]",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  fullWidth = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={[
        "inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 select-none cursor-pointer",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
