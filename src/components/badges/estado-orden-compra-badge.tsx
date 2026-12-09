import type { EstadoOrdenCompra } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ESTADO_ORDEN_COMPRA_STYLES: Record<EstadoOrdenCompra, BadgeStyleConfig> =
  {
    BORRADOR: {
      label: "Borrador",
      className: "bg-slate-100 text-slate-700 border-slate-300",
    },
    APROBADA: {
      label: "Aprobada",
      className: "bg-blue-100 text-blue-800 border-blue-300",
    },
    PARCIAL: {
      label: "Parcial",
      className: "bg-amber-100 text-amber-800 border-amber-300",
    },
    COMPLETADA: {
      label: "Completada",
      className: "bg-emerald-100 text-emerald-800 border-emerald-300",
    },
    CERRADA_PARCIAL: {
      label: "Cerrada parcial",
      className: "bg-indigo-100 text-indigo-800 border-indigo-300",
    },
    CANCELADA: {
      label: "Cancelada",
      className: "bg-rose-100 text-rose-800 border-rose-300",
    },
  };

export function EstadoOrdenCompraBadge({
  estado,
  className,
}: {
  estado: EstadoOrdenCompra;
  className?: string;
}) {
  const config = ESTADO_ORDEN_COMPRA_STYLES[estado];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
