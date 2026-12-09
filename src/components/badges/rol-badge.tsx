import type { Rol } from "@prisma/client";
import {
  type BadgeStyleConfig,
  StatusBadge,
} from "@/components/badges/status-badge";

const ROL_STYLES: Record<Rol, BadgeStyleConfig> = {
  GERENTE: {
    label: "GERENTE",
    className: "bg-indigo-100 text-indigo-800 border-indigo-300",
  },
  ADMIN: {
    label: "ADMIN",
    className: "bg-slate-900 text-white border-slate-900",
  },
  COMPRAS: {
    label: "COMPRAS",
    className: "bg-blue-100 text-blue-800 border-blue-300",
  },
  OPERADOR: {
    label: "OPERADOR",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  POSTVENTA: {
    label: "POSTVENTA",
    className: "bg-orange-100 text-orange-800 border-orange-300",
  },
};

export function RolBadge({
  rol,
  className,
}: {
  rol: Rol;
  className?: string;
}) {
  const config = ROL_STYLES[rol];
  return (
    <StatusBadge
      label={config.label}
      toneClassName={config.className}
      className={className}
    />
  );
}
