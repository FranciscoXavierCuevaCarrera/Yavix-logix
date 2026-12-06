import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type Estado =
  | "DISPONIBLE"
  | "RESERVADO"
  | "EN_TRANSITO"
  | "DESPACHADO"
  | "EN_RMA_CLIENTE"
  | "EN_RMA_PROVEEDOR"
  | "BAJA"

const ESTILOS: Record<Estado, { etiqueta: string; clases: string }> = {
  DISPONIBLE: {
    etiqueta: "Disponible",
    clases: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  RESERVADO: {
    etiqueta: "Reservado",
    clases: "bg-amber-100 text-amber-800 border-amber-200",
  },
  EN_TRANSITO: {
    etiqueta: "En tránsito",
    clases: "bg-sky-100 text-sky-800 border-sky-200",
  },
  DESPACHADO: {
    etiqueta: "Despachado",
    clases: "bg-slate-100 text-slate-700 border-slate-200",
  },
  EN_RMA_CLIENTE: {
    etiqueta: "En RMA cliente",
    clases: "bg-orange-100 text-orange-800 border-orange-200",
  },
  EN_RMA_PROVEEDOR: {
    etiqueta: "En RMA proveedor",
    clases: "bg-purple-100 text-purple-800 border-purple-200",
  },
  BAJA: {
    etiqueta: "Baja",
    clases: "bg-red-100 text-red-800 border-red-200",
  },
}

export function EstadoBadge({
  estado,
  className,
}: {
  estado: Estado
  className?: string
}) {
  const { etiqueta, clases } = ESTILOS[estado]
  return (
<Badge variant="outline" className={cn(clases, className)}>
  {etiqueta}
</Badge>
  )
}