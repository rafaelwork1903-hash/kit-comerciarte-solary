import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { OrderStatus } from "@/lib/data";
import { ORDER_STATUS_LABELS } from "@/lib/format";
import { Badge, type BadgeTone } from "./Badge";

const STATUS_STYLE: Record<
  OrderStatus,
  { tone: BadgeTone; Icon: typeof Clock }
> = {
  pendiente: { tone: "warning", Icon: Clock },
  atendido: { tone: "success", Icon: CheckCircle2 },
  cancelado: { tone: "error", Icon: XCircle },
};

/**
 * Semantic status pill shared by the admin inbox and client order history.
 */
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { tone, Icon } = STATUS_STYLE[status];
  return (
    <Badge tone={tone} icon={<Icon className="h-3.5 w-3.5" />}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
