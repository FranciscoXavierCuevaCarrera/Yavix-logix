import { NextResponse } from "next/server";
import { obtenerAlertasStockBajo, obtenerResumenStockPorProducto, prisma } from "@/lib";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productoId = searchParams.get("productoId");

    if (productoId) {
      const resumen = await obtenerResumenStockPorProducto(productoId);
      return NextResponse.json({ resumen });
    }

    const [alertas, productos, unidades, accesorios] = await Promise.all([
      obtenerAlertasStockBajo(),
      prisma.producto.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
      prisma.unidadFisica.findMany({
        include: { producto: true, bodega: true, ubicacion: true },
        orderBy: { updatedAt: "desc" },
        take: 100,
      }),
      prisma.stockAccesorio.findMany({
        include: { producto: true, bodega: true, ubicacion: true },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return NextResponse.json({ alertas, productos, unidades, accesorios });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}