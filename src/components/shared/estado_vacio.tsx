type PropiedadesEstadoVacio = {
  titulo: string;
  descripcion?: string;
};

export function EstadoVacio({ titulo, descripcion }: PropiedadesEstadoVacio) {
  return (
    <div className="rounded-lg border bg-white p-8 text-center">
      <p className="font-medium text-slate-700">{titulo}</p>
      {descripcion ? (
        <p className="mt-1 text-sm text-slate-500">{descripcion}</p>
      ) : null}
    </div>
  );
}