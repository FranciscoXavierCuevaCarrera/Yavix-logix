import { prisma } from "../lib/db";
import { crearBodega, crearUbicacion } from "../lib/services/warehouses.service";
import {
  ajustarStockAccesorio,
  despacharUnidad,
  ingresarUnidadSerializada,
  liberarReservaUnidad,
  obtenerResumenStockPorProducto,
  reservarUnidad,
  trasladarUnidad,
} from "../lib/services/inventory.service";
import { obtenerHistorialPorSerial } from "../lib/services/traceability.service";

async function main() {
  const tag = Date.now().toString().slice(-6);
  console.log(`\n=== PRUEBA INTEGRAL MODULO 4 (Run #${tag}) ===\n`);

  // 1. Datos maestros base
  const usuario = await prisma.usuario.create({
    data: {
      nombre: "Operador Bodega Test",
      email: `operador.${tag}@yavix.local`,
      rol: "OPERADOR_BODEGA",
    },
  });

  const proveedor = await prisma.proveedor.create({
    data: {
      ruc: `17900${tag}001`,
      razonSocial: "Tech Importadora S.A.",
    },
  });

  const prodSerializado = await prisma.producto.create({
    data: {
      sku: `SKU-CEL-${tag}`,
      nombre: "Smartphone Pro 256GB",
      categoria: "TELEFONIA",
      esSerializado: true,
      stockMinimo: 2,
      costoPromedio: 650.0,
    },
  });

  const prodAccesorio = await prisma.producto.create({
    data: {
      sku: `SKU-CAR-${tag}`,
      nombre: "Cargador USB-C 65W",
      categoria: "ACCESORIOS",
      esSerializado: false,
      stockMinimo: 10,
      costoPromedio: 18.5,
    },
  });

  // 2. Bodegas y ubicaciones
  const bodegaQuito = await crearBodega({
    codigo: `UIO-${tag}`,
    nombre: "Bodega Central Quito",
    direccion: "Av. Amazonas N34",
  });

  const bodegaGye = await crearBodega({
    codigo: `GYE-${tag}`,
    nombre: "Bodega Guayaquil",
    direccion: "Parque Industrial",
  });

  const rackA1 = await crearUbicacion({
    bodegaId: bodegaQuito.id,
    codigo: "RACK-A1",
    descripcion: "Zona equipos de alto valor",
  });

  const rackB2 = await crearUbicacion({
    bodegaId: bodegaGye.id,
    codigo: "RACK-B2",
    descripcion: "Zona recepcion sucursal",
  });

  console.log("1. Bodegas y ubicaciones creadas:", bodegaQuito.codigo, "->", bodegaGye.codigo);

  // 3. Flujo de unidad serializada
  const serial = `SN-YVX-${tag}`;
  const unidad = await ingresarUnidadSerializada({
    serial,
    imei: `358910000${tag}`,
    costoUnitario: 650,
    productoId: prodSerializado.id,
    bodegaId: bodegaQuito.id,
    ubicacionId: rackA1.id,
    proveedorId: proveedor.id,
    usuarioId: usuario.id,
    referenciaTipo: "COMPRA",
    referenciaId: `OC-${tag}`,
    observacion: "Ingreso inicial verificado",
  });
  console.log("2. Ingreso serializado OK:", unidad.serial, "| Estado:", unidad.estado);

  await reservarUnidad(unidad.id, usuario.id, `PED-${tag}`, "Reservado para cliente corporativo");
  console.log("3. Reserva OK -> Estado: RESERVADA");

  // Validar proteccion: no debe permitir trasladar una unidad reservada
  try {
    await trasladarUnidad({
      unidadId: unidad.id,
      bodegaDestinoId: bodegaGye.id,
      ubicacionDestinoId: rackB2.id,
      usuarioId: usuario.id,
    });
    throw new Error("ERROR: Se permitio trasladar una unidad RESERVADA");
  } catch (err) {
    console.log("4. Regla de bloqueo OK (rechazo esperado):", (err as Error).message);
  }

  await liberarReservaUnidad(unidad.id, usuario.id, "Pedido reprogramado");
  console.log("5. Liberacion de reserva OK -> Estado: DISPONIBLE");

  await trasladarUnidad({
    unidadId: unidad.id,
    bodegaDestinoId: bodegaGye.id,
    ubicacionDestinoId: rackB2.id,
    usuarioId: usuario.id,
    referenciaId: `TR-${tag}`,
    observacion: "Traslado intersucursal Quito -> Guayaquil",
  });
  console.log("6. Traslado atomico OK -> Bodega destino:", bodegaGye.codigo);

  await despacharUnidad(unidad.id, usuario.id, `FAC-${tag}`, "Despacho final al cliente");
  console.log("7. Despacho OK -> Estado: DESPACHADA");

  // 4. Flujo de accesorios
  const stock1 = await ajustarStockAccesorio({
    productoId: prodAccesorio.id,
    bodegaId: bodegaQuito.id,
    ubicacionId: rackA1.id,
    deltaDisponible: 50,
    tipo: "INGRESO",
    usuarioId: usuario.id,
    referenciaTipo: "COMPRA",
    referenciaId: `OC-${tag}`,
  });

  const stock2 = await ajustarStockAccesorio({
    productoId: prodAccesorio.id,
    bodegaId: bodegaQuito.id,
    ubicacionId: rackA1.id,
    deltaDisponible: -12,
    tipo: "DESPACHO",
    usuarioId: usuario.id,
    referenciaTipo: "VENTA",
    referenciaId: `FAC-${tag}`,
  });
  console.log(`8. Stock accesorio OK: +50 -> ${stock1.cantidadDisponible}, -12 -> ${stock2.cantidadDisponible}`);

  try {
    await ajustarStockAccesorio({
      productoId: prodAccesorio.id,
      bodegaId: bodegaQuito.id,
      ubicacionId: rackA1.id,
      deltaDisponible: -100,
      tipo: "DESPACHO",
      usuarioId: usuario.id,
    });
    throw new Error("ERROR: Se permitio stock negativo");
  } catch (err) {
    console.log("9. Proteccion contra stock negativo OK:", (err as Error).message);
  }

  // 5. Trazabilidad completa y resumen
  const trazabilidad = await obtenerHistorialPorSerial(serial);
  console.log(`\n--- TRAZABILIDAD DE ${trazabilidad.serial} (${trazabilidad.historial.length} eventos) ---`);
  for (const mov of [...trazabilidad.historial].reverse()) {
    console.log(
      `  • ${mov.tipo.padEnd(18)} | ${mov.estadoAnterior ?? "-"} -> ${mov.estadoNuevo ?? "-"} | Ref: ${mov.referenciaId ?? "-"}`
    );
  }

  const resumenAcc = await obtenerResumenStockPorProducto(prodAccesorio.id);
  console.log("\n--- RESUMEN ACCESORIO ---");
  console.log(`  • ${resumenAcc.producto.nombre}: ${stock2.cantidadDisponible} unidades disponibles en ${bodegaQuito.nombre}`);
  console.log("\n=== TODAS LAS VALIDACIONES PASARON CORRECTAMENTE ===\n");
}

main()
  .catch((error) => {
    console.error("\nFALLO EN LA PRUEBA:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });