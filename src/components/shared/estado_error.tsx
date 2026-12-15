type PropiedadesEstadoError = {
  mensaje: string;
  onReintentar?: () => void;
};

export function EstadoError({ mensaje, onReintentar }: PropiedadesEstadoError) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-6 text-center"
    >
      <p className="font-medium text-red-700">{mensaje}</p>
      {onReintentar ? (
        <button
          type="button"
          onClick={onReintentar}
          className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
        >
          Intentar nuevamente
        </button>
      ) : null}
    </div>
  );
}
