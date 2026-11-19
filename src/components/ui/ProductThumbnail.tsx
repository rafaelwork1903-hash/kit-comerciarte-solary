import { useState } from "react";
import { BatteryCharging, Cpu, Plug, Sliders, Sun } from "lucide-react";
import type { ProductType } from "@/lib/data";

function renderCategoryIcon(type: ProductType, iconSize = "h-7 w-7") {
  const props = { className: `${iconSize} text-ink-subtle`, strokeWidth: 1.75 };
  switch (type) {
    case "panel":
      return <Sun {...props} />;
    case "inversor":
      return <Cpu {...props} />;
    case "bateria":
      return <BatteryCharging {...props} />;
    case "controlador":
      return <Sliders {...props} />;
    case "accesorio":
    default:
      return <Plug {...props} />;
  }
}

export function ProductThumbnail({
  src,
  alt,
  type,
  size = "md",
}: {
  src?: string;
  alt: string;
  type: ProductType;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const sizeClass =
    size === "xs"
      ? "h-10 w-10"
      : size === "sm"
        ? "h-14 w-14"
        : size === "lg"
          ? "h-44 w-full"
          : "h-20 w-20 sm:h-24 sm:w-24";

  const iconSize = size === "xs" ? "h-5 w-5" : "h-7 w-7";

  if (src && failedSrc !== src) {
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface-muted`}
      aria-hidden="true"
    >
      {renderCategoryIcon(type, iconSize)}
    </div>
  );
}
