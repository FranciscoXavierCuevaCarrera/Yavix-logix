import type { EstadoRMA } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ESTADO_RMA_STYLES: Record<EstadoRMA, BadgeStyleConfig> = {
  RECIBIDO_CLIENTE: {
    label: "Recibido cliente",
    className: "bg-orange-100 text-orange-800 border-orange-300",
  },
  EN_DIAGNOSTICO: {
    label: "En diagnóstico",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  ENVIADO_PROVEEDOR: {
    label: "Enviado proveedor",
    className: "bg-purple-100 text-purple-800 border-purple-300",
  },
  RESUELTO_REEMPLAZO: {
    label: "Resuelto reemplazo",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  RESUELTO_NOTA_CREDITO: {
    label: "Resuelto nota crédito",
    className: "bg-teal-100 text-teal-800 border-teal-300",
  },
  RECHAZADO: {
    label: "Rechazado",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
};

export function EstadoRMABadge({
  estado,
  className,
}: {
  estado: EstadoRMA;
  className?: string;
}) {
  const config = ESTADO_RMA_STYLES[estado];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
