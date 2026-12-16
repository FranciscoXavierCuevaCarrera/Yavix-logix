import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeVerCostos } from "@/lib/permissions";
import { queryReportesData } from "@/lib/queries/reportes";
import ReportesClient from "./reportes-client";

async function ReportesContent() {
  const user = await requirePageAuth([Rol.GERENTE]);
  const canViewCosts = puedeVerCostos(user.rol);
  const reportes = await queryReportesData({
    rol: user.rol,
    bodegaId: user.bodegaId,
  });

  return <ReportesClient reportes={reportes} canViewCosts={canViewCosts} />;
}

export default function ReportesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando centro de reportes gerenciales...
        </div>
      }
    >
      <ReportesContent />
    </Suspense>
  );
}
