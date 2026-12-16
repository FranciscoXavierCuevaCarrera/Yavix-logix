type PropiedadesModuloEnConstruccion = {
  titulo: string;
  descripcion: string;
};

// Úsalo solo en traslados y despachos si nadie los desarrolla.
export function ModuloEnConstruccion({
  titulo,
  descripcion,
}: PropiedadesModuloEnConstruccion) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <h1 className="text-xl font-semibold text-slate-900">{titulo}</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">{descripcion}</p>
      <span className="mt-4 inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        Módulo en construcción
      </span>
    </div>
  );
}