import { z } from "zod";

export const crearBodegaSchema = z.object({
  codigo: z.string().trim().min(2).max(30),
  nombre: z.string().trim().min(2).max(120),
  direccion: z.string().trim().max(255).optional(),
});

export const crearUbicacionSchema = z.object({
  bodegaId: z.string().min(1),
  codigo: z.string().trim().min(1).max(40),
  descripcion: z.string().trim().max(200).optional(),
});

export const ingresarUnidadSchema = z.object({
  serial: z.string().trim().min(3).max(100),
  imei: z.string().trim().min(10).max(20).optional(),
  costoUnitario: z.coerce.number().positive(),
  productoId: z.string().min(1),
  bodegaId: z.string().min(1),
  ubicacionId: z.string().min(1).optional(),
  proveedorId: z.string().min(1).optional(),
  usuarioId: z.string().min(1),
  referenciaTipo: z.string().trim().max(50).optional(),
  referenciaId: z.string().trim().max(100).optional(),
  observacion: z.string().trim().max(500).optional(),
});

export const trasladarUnidadSchema = z.object({
  unidadId: z.string().min(1),
  bodegaDestinoId: z.string().min(1),
  ubicacionDestinoId: z.string().min(1).optional(),
  usuarioId: z.string().min(1),
  referenciaId: z.string().trim().max(100).optional(),
  observacion: z.string().trim().max(500).optional(),
});

export const rmaUnidadSchema = z.object({
  unidadId: z.string().min(1),
  usuarioId: z.string().min(1),
  referenciaId: z.string().trim().max(100).optional(),
  observacion: z.string().trim().max(500).optional(),
});

export const bajaUnidadSchema = z.object({
  unidadId: z.string().min(1),
  usuarioId: z.string().min(1),
  motivo: z.string().trim().min(3, "El motivo de baja es obligatorio").max(500),
  referenciaId: z.string().trim().max(100).optional(),
});

export const ajustarStockAccesorioSchema = z.object({
  productoId: z.string().min(1),
  bodegaId: z.string().min(1),
  ubicacionId: z.string().min(1).optional(),
  deltaDisponible: z.number().int().refine((v) => v !== 0, "El ajuste no puede ser 0"),
  tipo: z.enum(["INGRESO", "DESPACHO", "AJUSTE", "BAJA"]).default("AJUSTE"),
  usuarioId: z.string().min(1),
  referenciaTipo: z.string().trim().max(50).optional(),
  referenciaId: z.string().trim().max(100).optional(),
  observacion: z.string().trim().max(500).optional(),
});

export const operacionAccesorioSchema = z.object({
  productoId: z.string().min(1),
  bodegaId: z.string().min(1),
  ubicacionId: z.string().min(1).optional(),
  cantidad: z.number().int().positive("La cantidad debe ser mayor a 0"),
  usuarioId: z.string().min(1),
  referenciaTipo: z.string().trim().max(50).optional(),
  referenciaId: z.string().trim().max(100).optional(),
  observacion: z.string().trim().max(500).optional(),
});

export type CrearBodegaInput = z.input<typeof crearBodegaSchema>;
export type CrearUbicacionInput = z.input<typeof crearUbicacionSchema>;
export type IngresarUnidadInput = z.input<typeof ingresarUnidadSchema>;
export type TrasladarUnidadInput = z.input<typeof trasladarUnidadSchema>;
export type RmaUnidadInput = z.input<typeof rmaUnidadSchema>;
export type BajaUnidadInput = z.input<typeof bajaUnidadSchema>;
export type AjustarStockAccesorioInput = z.input<typeof ajustarStockAccesorioSchema>;
export type OperacionAccesorioInput = z.input<typeof operacionAccesorioSchema>;