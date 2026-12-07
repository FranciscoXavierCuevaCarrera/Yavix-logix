import { CheckCircle2 } from "lucide-react";

import type { ProveedorInput } from "./proveedor-schema";

interface ProveedorResumenDemoProps {
  titulo: string;
  datos: ProveedorInput;
}

export function ProveedorResumenDemo({
  titulo,
  datos,
}: ProveedorResumenDemoProps) {
  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2
          className="mt-0.5 size-4 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <div className="space-y-1.5">
          <p className="font-medium">{titulo}</p>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-emerald-700">RUC</dt>
              <dd className="font-mono font-medium tabular-nums">
                {datos.ruc}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-700">Razón social</dt>
              <dd className="font-medium">{datos.razonSocial}</dd>
            </div>
            <div>
              <dt className="text-emerald-700">Contacto</dt>
              <dd>{datos.contacto ?? "Sin especificar"}</dd>
            </div>
            <div>
              <dt className="text-emerald-700">Email</dt>
              <dd>{datos.email ?? "Sin especificar"}</dd>
            </div>
            <div>
              <dt className="text-emerald-700">Teléfono</dt>
              <dd className="tabular-nums">
                {datos.telefono ?? "Sin especificar"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
