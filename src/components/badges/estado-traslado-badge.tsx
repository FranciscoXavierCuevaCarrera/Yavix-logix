import type { EstadoTraslado } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ESTADO_TRASLADO_STYLES: Record<EstadoTraslado, BadgeStyleConfig> = {
  PENDIENTE: {
    label: "Pendiente",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  EN_TRANSITO: {
    label: "En tránsito",
    className: "bg-blue-100 text-blue-800 border-blue-300",
  },
  RECIBIDA: {
    label: "Recibida",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  CANCELADA: {
    label: "Cancelada",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
};

export function EstadoTrasladoBadge({
  estado,
  className,
}: {
  estado: EstadoTraslado;
  className?: string;
}) {
  const config = ESTADO_TRASLADO_STYLES[estado];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
