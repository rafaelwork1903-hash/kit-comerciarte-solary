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
    <div className="flex items-center gap-1.5">
      {isOnline ? (
        <Badge
          tone="success"
          icon={<Wifi className="h-3.5 w-3.5" strokeWidth={2} />}
        >
          {compact ? (
            <>
              <span className="sm:hidden">Red OK</span>
              <span className="hidden sm:inline">En línea</span>
            </>
          ) : (
            "En línea"
          )}
        </Badge>
      ) : (
        <Badge
          tone="warning"
          icon={<WifiOff className="h-3.5 w-3.5" strokeWidth={2} />}
        >
          {compact ? (
            <>
              <span className="sm:hidden">Offline</span>
              <span className="hidden sm:inline">Sin conexión</span>
            </>
          ) : (
            "Sin conexión · Catálogo local"
          )}
        </Badge>
      )}
      {pendingCount > 0 ? (
        <Badge
          tone="warning"
          icon={<Clock className="h-3.5 w-3.5" strokeWidth={2} />}
        >
          <span className="tabular-nums">{pendingCount}</span>
          <span className="hidden sm:inline"> en cola</span>
        </Badge>
      ) : null}
    </div>
  );
}
