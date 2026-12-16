import { cn } from "@/lib/utils";
import type { EstadoUnidad } from "@prisma/client";

export type EstadoCompra =
  | "BORRADOR"
  | "PENDIENTE"
  | "PARCIAL"
  | "COMPLETADA"
  | "CANCELADA";

export type EstadoReporteCompra = "APROBADA" | "CERRADA_PARCIAL";

export type EstadoPedido =
  | "PENDIENTE_DESPACHO"
  | "EN_PREPARACION"
  | "DESPACHADO"
  | "CANCELADO";

export type EstadoRma =
  | "RECIBIDO_CLIENTE"
  | "EN_DIAGNOSTICO"
  | "ENVIADO_PROVEEDOR"
  | "RESUELTO_REEMPLAZO"
  | "RESUELTO_NOTA_CREDITO"
  | "RECHAZADO";

export type EstadoUsuario = "ACTIVO" | "INACTIVO";

export type EstadoChipValor =
  | EstadoCompra
  | EstadoReporteCompra
  | EstadoPedido
  | EstadoRma
  | EstadoUnidad
  | EstadoUsuario;

type Configuracion = { etiqueta: string; clases: string };

const gris = "bg-slate-100 text-slate-800 border-slate-200";
const ambar = "bg-amber-100 text-amber-800 border-amber-200";
const azul = "bg-sky-100 text-sky-800 border-sky-200";
const verde = "bg-emerald-100 text-emerald-800 border-emerald-200";
const rojo = "bg-red-100 text-red-800 border-red-200";
const naranja = "bg-orange-100 text-orange-800 border-orange-200";
const purpura = "bg-purple-100 text-purple-800 border-purple-200";

const configuracion: Record<EstadoChipValor, Configuracion> = {
  // Órdenes de compra
  BORRADOR: { etiqueta: "Borrador", clases: gris },
  PENDIENTE: { etiqueta: "Pendiente", clases: ambar },
  PARCIAL: { etiqueta: "Parcial", clases: azul },
  COMPLETADA: { etiqueta: "Completada", clases: verde },
  CANCELADA: { etiqueta: "Cancelada", clases: rojo },

  // Estados específicos del reporte de compras
  APROBADA: { etiqueta: "Aprobada", clases: verde },
  CERRADA_PARCIAL: { etiqueta: "Cerrada parcial", clases: naranja },

  // Pedidos de venta
  PENDIENTE_DESPACHO: { etiqueta: "Pendiente de despacho", clases: ambar },
  EN_PREPARACION: { etiqueta: "En preparación", clases: azul },
  DESPACHADO: { etiqueta: "Despachado", clases: gris },
  CANCELADO: { etiqueta: "Cancelado", clases: rojo },

  // Unidades físicas (DESPACHADO ya está definido en pedidos)
  DISPONIBLE: { etiqueta: "Disponible", clases: verde },
  RESERVADO: { etiqueta: "Reservado", clases: ambar },
  EN_TRANSITO: { etiqueta: "En tránsito", clases: azul },
  EN_RMA_CLIENTE: { etiqueta: "En RMA cliente", clases: naranja },
  EN_RMA_PROVEEDOR: { etiqueta: "En RMA proveedor", clases: purpura },
  DEVUELTO_CLIENTE: { etiqueta: "Devuelto a cliente", clases: "bg-cyan-100 text-cyan-800 border-cyan-300" },
  BAJA: { etiqueta: "Baja", clases: rojo },

  // Usuarios
  ACTIVO: { etiqueta: "Activo", clases: verde },
  INACTIVO: { etiqueta: "Inactivo", clases: gris },

  // Casos de RMA
  RECIBIDO_CLIENTE: { etiqueta: "Recibido del cliente", clases: naranja },
  EN_DIAGNOSTICO: { etiqueta: "En diagnóstico", clases: ambar },
  ENVIADO_PROVEEDOR: { etiqueta: "Enviado al proveedor", clases: purpura },
  RESUELTO_REEMPLAZO: { etiqueta: "Resuelto: reemplazo", clases: verde },
  RESUELTO_NOTA_CREDITO: { etiqueta: "Resuelto: nota de crédito", clases: verde },
  RECHAZADO: { etiqueta: "Rechazado", clases: rojo },
};

type PropiedadesEstadoChip = {
  estado: EstadoChipValor;
  className?: string;
};

export function EstadoChip({ estado, className }: PropiedadesEstadoChip) {
  const { etiqueta, clases } = configuracion[estado];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        clases,
        className
      )}
    >
      {etiqueta}
    </span>
  );
}