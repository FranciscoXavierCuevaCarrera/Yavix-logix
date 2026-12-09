import type { EstadoPedido } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ESTADO_PEDIDO_STYLES: Record<EstadoPedido, BadgeStyleConfig> = {
  PENDIENTE_DESPACHO: {
    label: "Pendiente despacho",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  EN_PREPARACION: {
    label: "En preparación",
    className: "bg-blue-100 text-blue-800 border-blue-300",
  },
  DESPACHADO: {
    label: "Despachado",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  CANCELADO: {
    label: "Cancelado",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
};

export function EstadoPedidoBadge({
  estado,
  className,
}: {
  estado: EstadoPedido;
  className?: string;
}) {
  const config = ESTADO_PEDIDO_STYLES[estado];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
