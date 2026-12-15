"use server";

import { z } from "zod";
import { puedeVerCostos, puedeVerModulo, type Rol } from "@/lib/permissions";
import { obtenerSesionActual, type SesionActual } from "@/lib/session";
import { normalizarSerie, obtenerAlmacenMock } from "@/lib/server/almacen-mock";
import { obtenerProductoPorId } from "@/lib/services/productos.service";
import { bodegasMock } from "@/types/bodega";
import type {
  EstadoUnidad,
  StockAccesorio,
  UnidadDespacho,
  UnidadFisica,
} from "@/types/unidad-fisica";

type RegistrarUnidadDatos = {
  numeroSerie: string;
  imei: string | null;
  productoId: string;
  bodegaId: string;
  compraId: string;
};

const esquemaReserva = z.object({
  codigo: z.string().trim().min(1, "Ingresa o escanea un código de serie o IMEI."),
  pedidoId: z.string().trim().min(1, "Selecciona un pedido válido."),
});

const esquemaLiberacion = z.object({
  codigo: z.string().trim().min(1, "Código o identificador de unidad inválido."),
  pedidoId: z.string().trim().min(1, "Identificador de pedido inválido."),
});

async function requerirSesion(): Promise<SesionActual> {
  const sesion = await obtenerSesionActual();
  if (!sesion) {
    throw new Error("Sesión no válida. Inicia sesión nuevamente.");
  }
  return sesion;
}

function sinCostos(unidad: UnidadFisica): UnidadDespacho {
  const { costoAdquisicion: _omitido, ...unidadSinCostos } = unidad;
  void _omitido;
  return { ...unidadSinCostos };
}

function sanitizarUnidadPorRol(unidad: UnidadFisica, rol: Rol): UnidadFisica {
  if (!puedeVerCostos(rol)) {
    return sinCostos(unidad);
  }
  return { ...unidad };
}

function buscarUnidadPorCodigo(
  unidades: UnidadFisica[],
  codigoNormalizado: string
): UnidadFisica | undefined {
  return unidades.find(
    (unidad) =>
      normalizarSerie(unidad.numeroSerie) === codigoNormalizado ||
      (unidad.imei !== null && normalizarSerie(unidad.imei) === codigoNormalizado)
  );
}

export async function registrarUnidad(
  datos: RegistrarUnidadDatos
): Promise<UnidadFisica> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "recepcion")) {
    throw new Error("No tienes permisos para registrar unidades.");
  }

  if (sesion.rol === "OPERADOR") {
    if (!sesion.bodegaId || datos.bodegaId !== sesion.bodegaId) {
      throw new Error("No tienes autorización para recibir unidades en otra bodega.");
    }
  }

  const numeroSerie = normalizarSerie(datos.numeroSerie);
  const imeiNormalizado = datos.imei?.trim()
    ? normalizarSerie(datos.imei)
    : null;

  if (!numeroSerie) {
    throw new Error("El número de serie es obligatorio");
  }

  const almacen = obtenerAlmacenMock();

  const duplicada = almacen.unidades.some(
    (unidad) =>
      normalizarSerie(unidad.numeroSerie) === numeroSerie ||
      (imeiNormalizado !== null &&
        unidad.imei !== null &&
        normalizarSerie(unidad.imei) === imeiNormalizado)
  );

  if (duplicada) {
    throw new Error("La serie o el IMEI ya está registrado");
  }

  const producto = await obtenerProductoPorId(datos.productoId);

  if (!producto || !producto.activo) {
    throw new Error("El producto no existe o está inactivo");
  }

  if (
    !bodegasMock.some(
      (bodega) => bodega.id === datos.bodegaId && bodega.activa
    )
  ) {
    throw new Error("La bodega no existe o está inactiva");
  }

  const nuevaUnidad: UnidadFisica = {
    id: `uni-${String(almacen.siguienteConsecutivoUnidad).padStart(3, "0")}`,
    productoId: datos.productoId,
    numeroSerie,
    imei: imeiNormalizado,
    compraId: datos.compraId,
    pedidoVentaId: null,
    estado: "DISPONIBLE",
    bodegaId: datos.bodegaId,
    ubicacionId: null,
    fechaIngreso: new Date().toISOString().slice(0, 10),
    fechaFinGarantia: null,
    costoAdquisicion: producto.costoPromedio,
  };

  almacen.siguienteConsecutivoUnidad += 1;
  almacen.unidades.push(nuevaUnidad);

  return sanitizarUnidadPorRol(nuevaUnidad, sesion.rol);
}

export async function obtenerUnidades(): Promise<UnidadFisica[]> {
  const sesion = await requerirSesion();

  if (
    !puedeVerModulo(sesion.rol, "inventario") &&
    !puedeVerModulo(sesion.rol, "rma") &&
    !puedeVerModulo(sesion.rol, "despachos")
  ) {
    throw new Error("No tienes permisos para consultar el inventario.");
  }

  const almacen = obtenerAlmacenMock();
  const visibles =
    sesion.rol === "OPERADOR"
      ? almacen.unidades.filter(
          (unidad) => Boolean(sesion.bodegaId) && unidad.bodegaId === sesion.bodegaId
        )
      : almacen.unidades;

  return visibles.map((unidad) =>
    sanitizarUnidadPorRol(unidad, sesion.rol)
  );
}

export async function obtenerUnidadPorSerie(
  codigo: string
): Promise<UnidadFisica | null> {
  const sesion = await requerirSesion();

  if (
    !puedeVerModulo(sesion.rol, "inventario") &&
    !puedeVerModulo(sesion.rol, "recepcion") &&
    !puedeVerModulo(sesion.rol, "despachos") &&
    !puedeVerModulo(sesion.rol, "rma")
  ) {
    throw new Error("No tienes permisos para consultar unidades.");
  }

  const codigoNormalizado = normalizarSerie(codigo);
  if (!codigoNormalizado) {
    return null;
  }

  const almacen = obtenerAlmacenMock();
  const encontrada = buscarUnidadPorCodigo(almacen.unidades, codigoNormalizado);

  return encontrada ? sanitizarUnidadPorRol(encontrada, sesion.rol) : null;
}

export async function cambiarEstadoUnidad(
  id: string,
  estado: EstadoUnidad
): Promise<UnidadFisica> {
  const sesion = await requerirSesion();

  if (
    !puedeVerModulo(sesion.rol, "despachos") &&
    !puedeVerModulo(sesion.rol, "rma") &&
    sesion.rol !== "ADMIN"
  ) {
    throw new Error("No tienes permisos para cambiar el estado de la unidad.");
  }

  const almacen = obtenerAlmacenMock();
  const indice = almacen.unidades.findIndex((unidad) => unidad.id === id);

  if (indice === -1) {
    throw new Error("Unidad no encontrada");
  }

  if (
    sesion.rol === "OPERADOR" &&
    (!sesion.bodegaId || almacen.unidades[indice].bodegaId !== sesion.bodegaId)
  ) {
    throw new Error("No tienes autorización sobre unidades de otra bodega.");
  }

  almacen.unidades[indice] = {
    ...almacen.unidades[indice],
    estado,
    pedidoVentaId: estado === "DISPONIBLE" ? null : almacen.unidades[indice].pedidoVentaId,
  };

  return sanitizarUnidadPorRol(almacen.unidades[indice], sesion.rol);
}

export async function despacharUnidades(
  codigos: string[],
  productoId: string
): Promise<UnidadFisica[]> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "despachos")) {
    throw new Error("No tienes permisos para despachar unidades.");
  }

  if (codigos.length === 0) {
    throw new Error("Debes escanear al menos una unidad.");
  }

  const almacen = obtenerAlmacenMock();
  const unidadesEscaneadas = new Set<string>();
  const unidadesEncontradas: UnidadFisica[] = [];

  for (const codigoBruto of codigos) {
    const codigo = normalizarSerie(codigoBruto);
    if (!codigo) {
      throw new Error("Se recibió un código de serie vacío.");
    }

    const unidad = buscarUnidadPorCodigo(almacen.unidades, codigo);

    if (!unidad) {
      throw new Error(`No existe una unidad con el código ${codigo}.`);
    }

    if (unidadesEscaneadas.has(unidad.id)) {
      throw new Error("No puedes escanear una misma unidad dos veces.");
    }

    if (unidad.productoId !== productoId) {
      throw new Error(`La unidad ${codigo} no pertenece al producto del pedido.`);
    }

    if (
      sesion.rol === "OPERADOR" &&
      (!sesion.bodegaId || unidad.bodegaId !== sesion.bodegaId)
    ) {
      throw new Error(`La unidad ${codigo} no pertenece a tu bodega autorizada.`);
    }

    if (unidad.estado !== "DISPONIBLE" && unidad.estado !== "RESERVADO") {
      throw new Error(`La unidad ${codigo} no está disponible para despacho.`);
    }

    unidadesEscaneadas.add(unidad.id);
    unidadesEncontradas.push(unidad);
  }

  for (const unidad of unidadesEncontradas) {
    unidad.estado = "DESPACHADO";
  }

  return unidadesEncontradas.map((unidad) =>
    sanitizarUnidadPorRol(unidad, sesion.rol)
  );
}

export async function reservarUnidadParaPedido(
  codigoBruto: string,
  pedidoId: string
): Promise<UnidadDespacho> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "despachos")) {
    throw new Error("No tienes permisos para reservar unidades en despachos.");
  }

  const validacion = esquemaReserva.safeParse({
    codigo: codigoBruto,
    pedidoId,
  });

  if (!validacion.success) {
    throw new Error(validacion.error.issues[0]?.message ?? "Datos inválidos.");
  }

  const codigo = normalizarSerie(validacion.data.codigo);
  const almacen = obtenerAlmacenMock();

  const pedido = almacen.pedidos.find(
    (item) => item.id === validacion.data.pedidoId
  );

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  if (sesion.rol === "OPERADOR") {
    if (!sesion.bodegaId || pedido.bodegaId !== sesion.bodegaId) {
      throw new Error("No tienes autorización para operar pedidos de otra bodega.");
    }
  }

  if (pedido.estado !== "EN_PREPARACION") {
    throw new Error("El pedido debe estar en preparación para escanear series.");
  }

  const producto = await obtenerProductoPorId(pedido.productoId);
  if (!producto || !producto.requiereSerie) {
    throw new Error("Este producto no requiere escaneo de números de serie.");
  }

  const yaReservadas = almacen.unidades.filter(
    (item) => item.pedidoVentaId === pedido.id && item.estado === "RESERVADO"
  );

  if (yaReservadas.length >= pedido.cantidad) {
    throw new Error("Ya escaneaste todas las unidades requeridas para este pedido.");
  }

  const unidad = buscarUnidadPorCodigo(almacen.unidades, codigo);

  if (!unidad) {
    throw new Error(`No existe una unidad con el código ${codigo}.`);
  }

  if (unidad.productoId !== pedido.productoId) {
    throw new Error(`La unidad ${codigo} no pertenece al producto del pedido.`);
  }

  if (unidad.bodegaId !== pedido.bodegaId) {
    throw new Error(`La unidad ${codigo} pertenece a otra bodega.`);
  }

  if (
    sesion.rol === "OPERADOR" &&
    (!sesion.bodegaId || unidad.bodegaId !== sesion.bodegaId)
  ) {
    throw new Error(`La unidad ${codigo} no corresponde a tu bodega autorizada.`);
  }

  if (unidad.estado === "RESERVADO") {
    if (unidad.pedidoVentaId === pedido.id) {
      throw new Error(`La serie ${codigo} ya fue reservada en este pedido.`);
    }
    throw new Error(`La unidad ${codigo} ya está reservada para otro pedido.`);
  }

  if (unidad.estado === "DESPACHADO") {
    throw new Error(`La unidad ${codigo} ya fue despachada anteriormente.`);
  }

  if (unidad.estado !== "DISPONIBLE") {
    throw new Error(
      `La unidad ${codigo} no está disponible (estado: ${unidad.estado}).`
    );
  }

  unidad.estado = "RESERVADO";
  unidad.pedidoVentaId = pedido.id;

  return sinCostos(unidad);
}

export async function liberarUnidadDePedido(
  codigoOId: string,
  pedidoId: string
): Promise<UnidadDespacho> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "despachos")) {
    throw new Error("No tienes permisos para liberar unidades.");
  }

  const validacion = esquemaLiberacion.safeParse({
    codigo: codigoOId,
    pedidoId,
  });

  if (!validacion.success) {
    throw new Error(validacion.error.issues[0]?.message ?? "Datos inválidos.");
  }

  const almacen = obtenerAlmacenMock();
  const pedido = almacen.pedidos.find(
    (item) => item.id === validacion.data.pedidoId
  );

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  if (sesion.rol === "OPERADOR") {
    if (!sesion.bodegaId || pedido.bodegaId !== sesion.bodegaId) {
      throw new Error("No tienes autorización sobre pedidos de otra bodega.");
    }
  }

  if (pedido.estado !== "EN_PREPARACION") {
    throw new Error("Solo se pueden liberar series de pedidos en preparación.");
  }

  const codigoNormalizado = normalizarSerie(validacion.data.codigo);
  const unidad = almacen.unidades.find(
    (item) =>
      item.pedidoVentaId === pedido.id &&
      item.estado === "RESERVADO" &&
      (item.id === validacion.data.codigo ||
        normalizarSerie(item.numeroSerie) === codigoNormalizado ||
        (item.imei !== null && normalizarSerie(item.imei) === codigoNormalizado))
  );

  if (!unidad) {
    throw new Error("La unidad no está reservada para este pedido.");
  }

  unidad.estado = "DISPONIBLE";
  unidad.pedidoVentaId = null;

  return sinCostos(unidad);
}

export async function obtenerStockAccesorioBodega(
  productoId: string,
  bodegaId: string
): Promise<StockAccesorio | null> {
  const sesion = await requerirSesion();

  if (
    sesion.rol === "OPERADOR" &&
    (!sesion.bodegaId || sesion.bodegaId !== bodegaId)
  ) {
    throw new Error("No tienes autorización para consultar stock de otra bodega.");
  }

  const almacen = obtenerAlmacenMock();
  const stock = almacen.stockAccesorios.find(
    (item) => item.productoId === productoId && item.bodegaId === bodegaId
  );

  return stock ? { ...stock } : null;
}

export async function obtenerStockAccesorios(): Promise<StockAccesorio[]> {
  const sesion = await requerirSesion();

  if (
    !puedeVerModulo(sesion.rol, "inventario") &&
    !puedeVerModulo(sesion.rol, "despachos")
  ) {
    throw new Error("No tienes permisos para consultar el stock de accesorios.");
  }

  const almacen = obtenerAlmacenMock();

  if (sesion.rol === "OPERADOR") {
    if (!sesion.bodegaId) {
      return [];
    }

    return almacen.stockAccesorios
      .filter((item) => item.bodegaId === sesion.bodegaId)
      .map((item) => ({ ...item }));
  }

  return almacen.stockAccesorios.map((item) => ({ ...item }));
}

export async function trasladarUnidadABodega(
  id: string,
  bodegaDestinoId: string
): Promise<UnidadFisica> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "traslados")) {
    throw new Error("No tienes permisos para recibir traslados.");
  }

  const almacen = obtenerAlmacenMock();
  const unidad = almacen.unidades.find((item) => item.id === id);

  if (!unidad) {
    throw new Error("Unidad no encontrada.");
  }

  const bodega = bodegasMock.find(
    (item) => item.id === bodegaDestinoId && item.activa
  );

  if (!bodega) {
    throw new Error("La bodega de destino no existe o está inactiva.");
  }

  if (unidad.estado !== "EN_TRANSITO") {
    throw new Error("La unidad no está en tránsito.");
  }

  unidad.bodegaId = bodegaDestinoId;
  unidad.ubicacionId = null;
  unidad.pedidoVentaId = null;
  unidad.estado = "DISPONIBLE";

  return sanitizarUnidadPorRol(unidad, sesion.rol);
}
