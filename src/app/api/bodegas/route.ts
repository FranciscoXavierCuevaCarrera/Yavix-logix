import { NextResponse } from "next/server";
import { crearBodega, crearUbicacion, listarBodegas } from "@/lib";

export async function GET() {
  try {
    const bodegas = await listarBodegas(false);
    return NextResponse.json({ bodegas });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body?.tipo === "ubicacion") {
      const ubicacion = await crearUbicacion(body);
      return NextResponse.json({ ubicacion }, { status: 201 });
    }
    const bodega = await crearBodega(body);
    return NextResponse.json({ bodega }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}