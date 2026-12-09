import type { EstadoUnidad } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ESTADO_UNIDAD_STYLES: Record<EstadoUnidad, BadgeStyleConfig> = {
  DISPONIBLE: {
    label: "Disponible",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  RESERVADO: {
    label: "Reservado",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  EN_TRANSITO: {
    label: "En tránsito",
    className: "bg-blue-100 text-blue-800 border-blue-300",
  },
  DESPACHADO: {
    label: "Despachado",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  EN_RMA_CLIENTE: {
    label: "En RMA cliente",
    className: "bg-orange-100 text-orange-800 border-orange-300",
  },
  EN_RMA_PROVEEDOR: {
    label: "En RMA proveedor",
    className: "bg-purple-100 text-purple-800 border-purple-300",
  },
  DEVUELTO_CLIENTE: {
    label: "Devuelto a cliente",
    className: "bg-cyan-100 text-cyan-800 border-cyan-300",
  },
  BAJA: {
    label: "Baja",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
};

export function EstadoUnidadBadge({
  estado,
  className,
}: {
  estado: EstadoUnidad;
  className?: string;
}) {
  const config = ESTADO_UNIDAD_STYLES[estado];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
