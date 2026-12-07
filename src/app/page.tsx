import InventarioDashboard from "@/components/InventarioDashboard";
import { listarBodegas, obtenerAlertasStockBajo, prisma } from "@/lib";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [bodegas, alertas, productos, unidades, accesorios, usuario] = await Promise.all([
    listarBodegas(false),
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
    prisma.usuario.findFirst({ where: { activo: true }, orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <InventarioDashboard
      bodegas={bodegas}
      unidades={unidades}
      accesorios={accesorios}
      alertas={alertas}
      productos={productos}
      usuarioDefaultId={usuario?.id ?? ""}
    />
  );
}