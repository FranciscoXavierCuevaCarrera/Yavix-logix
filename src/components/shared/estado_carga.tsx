type PropiedadesEstadoCarga = {
  mensaje?: string;
};

export function EstadoCarga({ mensaje = "Cargando..." }: PropiedadesEstadoCarga) {
  return (
    <div
      role="status"
      className="rounded-lg border bg-white p-8 text-center text-slate-600"
    >
      {mensaje}
    </div>
  );
}