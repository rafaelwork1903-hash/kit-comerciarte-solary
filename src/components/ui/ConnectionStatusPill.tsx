import { Clock, Wifi, WifiOff } from "lucide-react";
import { Badge } from "./Badge";

export function ConnectionStatusPill({
  isOnline,
  pendingCount = 0,
  compact = false,
}: {
  isOnline: boolean;
  pendingCount?: number;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {isOnline ? (
        compact ? (
          <Badge tone="success">
            <span className="inline-flex items-center min-[420px]:gap-1.5">
              <Wifi
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="sr-only min-[420px]:not-sr-only min-[420px]:inline sm:hidden">
                Red OK
              </span>
              <span className="hidden sm:inline">En línea</span>
            </span>
          </Badge>
        ) : (
          <Badge
            tone="success"
            icon={<Wifi className="h-3.5 w-3.5" strokeWidth={2} />}
          >
            En línea
          </Badge>
        )
      ) : compact ? (
        <Badge tone="warning">
          <span className="inline-flex items-center min-[420px]:gap-1.5">
            <WifiOff
              className="h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="sr-only min-[420px]:not-sr-only min-[420px]:inline sm:hidden">
              Offline
            </span>
            <span className="hidden sm:inline">Sin conexión</span>
          </span>
        </Badge>
      ) : (
        <Badge
          tone="warning"
          icon={<WifiOff className="h-3.5 w-3.5" strokeWidth={2} />}
        >
          Sin conexión · Catálogo local
        </Badge>
      )}
      {pendingCount > 0 ? (
        <span className={compact ? "hidden sm:inline-flex" : "inline-flex"}>
          <Badge
            tone="warning"
            icon={<Clock className="h-3.5 w-3.5" strokeWidth={2} />}
          >
            <span className="tabular-nums">{pendingCount}</span>
            <span className="hidden sm:inline"> en cola</span>
          </Badge>
        </span>
      ) : null}
    </div>
  );
}
