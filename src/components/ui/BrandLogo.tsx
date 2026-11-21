/**
 * Official ComerciArte SolarKit brand mark and lockup.
 * - `full`: loads `/brand/logo.svg` (horizontal lockup) over `--color-brand-plate`
 *   so dark `#333` letterforms remain WCAG AAA legible in dark mode without
 *   duplicating raw SVG paths in TypeScript.
 * - `header`: pairs the square 1:1 emblem `/icons/icon.svg` (`#a7ad2a`) with the
 *   `ComerciArte SolarKit` title for compact header legibility across breakpoints.
 */
export function BrandLogo({
  variant = "header",
}: {
  variant?: "header" | "full";
}) {
  if (variant === "full") {
    return (
      <span className="inline-flex max-w-full items-center rounded-[var(--radius-control)] bg-brand-plate dark:px-2.5 dark:py-1.5">
        <img
          src="/brand/logo.svg"
          alt="ComerciArte SolarKit"
          className="h-8 sm:h-9 w-auto max-w-full object-contain select-none"
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
      <img
        src="/icons/icon.svg"
        alt=""
        aria-hidden="true"
        className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 object-contain select-none"
      />
      <span className="text-xs sm:text-base font-bold tracking-tight leading-tight line-clamp-2 sm:truncate">
        ComerciArte SolarKit
      </span>
    </span>
  );
}
