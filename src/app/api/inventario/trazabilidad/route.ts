import { NextResponse } from "next/server";
import { obtenerHistorialPorImei, obtenerHistorialPorSerial } from "@/lib";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const serial = searchParams.get("serial")?.trim();
    const imei = searchParams.get("imei")?.trim();

    if (!serial && !imei) {
      return NextResponse.json({ error: "Debes enviar serial o imei" }, { status: 400 });
    }

    const unidad = serial
      ? await obtenerHistorialPorSerial(serial)
      : await obtenerHistorialPorImei(imei!);

    return NextResponse.json({ unidad });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 404 });
  }
}