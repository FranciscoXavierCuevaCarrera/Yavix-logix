import { NextResponse } from "next/server";
import {
  ajustarStockAccesorio,
  darDeBajaUnidad,
  despacharStockReservadoAccesorio,
  despacharUnidad,
  enviarUnidadARma,
  ingresarUnidadSerializada,
  liberarReservaAccesorio,
  liberarReservaUnidad,
  listarMovimientos,
  reingresarUnidadDesdeRma,
  reservarStockAccesorio,
  reservarUnidad,
  trasladarUnidad,
} from "@/lib";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const movimientos = await listarMovimientos({
      productoId: searchParams.get("productoId") || undefined,
      bodegaId: searchParams.get("bodegaId") || undefined,
      limit: Number(searchParams.get("limit") || 50),
    });
    return NextResponse.json({ movimientos });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const accion = String(body?.accion ?? "");

    switch (accion) {
      case "INGRESAR_UNIDAD":
        return NextResponse.json({ data: await ingresarUnidadSerializada(body) }, { status: 201 });
      case "RESERVAR_UNIDAD":
        return NextResponse.json({ data: await reservarUnidad(body.unidadId, body.usuarioId, body.referenciaId, body.observacion) });
      case "LIBERAR_RESERVA_UNIDAD":
        return NextResponse.json({ data: await liberarReservaUnidad(body.unidadId, body.usuarioId, body.observacion) });
      case "DESPACHAR_UNIDAD":
        return NextResponse.json({ data: await despacharUnidad(body.unidadId, body.usuarioId, body.referenciaId, body.observacion) });
      case "TRASLADAR_UNIDAD":
        return NextResponse.json({ data: await trasladarUnidad(body) });
      case "ENVIAR_RMA":
        return NextResponse.json({ data: await enviarUnidadARma(body) });
      case "REINGRESAR_RMA":
        return NextResponse.json({ data: await reingresarUnidadDesdeRma(body) });
      case "BAJA_UNIDAD":
        return NextResponse.json({ data: await darDeBajaUnidad(body) });
      case "AJUSTAR_ACCESORIO":
        return NextResponse.json({ data: await ajustarStockAccesorio(body) });
      case "RESERVAR_ACCESORIO":
        return NextResponse.json({ data: await reservarStockAccesorio(body) });
      case "LIBERAR_ACCESORIO":
        return NextResponse.json({ data: await liberarReservaAccesorio(body) });
      case "DESPACHAR_ACCESORIO":
        return NextResponse.json({ data: await despacharStockReservadoAccesorio(body) });
      default:
        return NextResponse.json({ error: `Accion no soportada: ${accion}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}