import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import RmaClient, { type RmaCasoRow } from "./rma-client";

async function RmaContent() {
  const user = await requirePageAuth([Rol.GERENTE, Rol.ADMIN, Rol.POSTVENTA]);
  const canEdit = user.rol === Rol.ADMIN || user.rol === Rol.POSTVENTA;

  const rawCasos = await prisma.casoRMA.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      codigo: true,
      estado: true,
      garantiaClienteVigente: true,
      garantiaProveedorVigente: true,
      fallaReportada: true,
      diagnostico: true,
      guiaRetornoProv: true,
      resolucionNotas: true,
      fechaEnvioProveedor: true,
      fechaCierre: true,
      fechaEntregaCliente: true,
      createdAt: true,
      unidadFisica: {
        select: {
          numeroSerie: true,
          producto: { select: { sku: true, nombre: true } },
        },
      },
      unidadReemplazo: {
        select: { numeroSerie: true },
      },
      proveedor: {
        select: { razonSocial: true },
      },
      atendidoPor: {
        select: { nombre: true },
      },
    },
  });

  const casos: RmaCasoRow[] = rawCasos.map((c) => ({
    id: c.id,
    codigo: c.codigo,
    estado: c.estado,
    numeroSerie: c.unidadFisica.numeroSerie,
    sku: c.unidadFisica.producto.sku,
    productoNombre: c.unidadFisica.producto.nombre,
    serieReemplazo: c.unidadReemplazo?.numeroSerie ?? null,
    proveedorNombre: c.proveedor.razonSocial,
    atendidoPorNombre: c.atendidoPor.nombre,
    garantiaClienteVigente: c.garantiaClienteVigente,
    garantiaProveedorVigente: c.garantiaProveedorVigente,
    fallaReportada: c.fallaReportada,
    diagnostico: c.diagnostico,
    guiaRetornoProv: c.guiaRetornoProv,
    resolucionNotas: c.resolucionNotas,
    fechaEnvioProveedor: c.fechaEnvioProveedor?.toISOString() ?? null,
    fechaCierre: c.fechaCierre?.toISOString() ?? null,
    fechaEntregaCliente: c.fechaEntregaCliente?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  }));

  return <RmaClient casos={casos} canEdit={canEdit} />;
}

export default function RmaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando casos RMA y garantías...
        </div>
      }
    >
      <RmaContent />
    </Suspense>
  );
}
