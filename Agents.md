# AGENTS.md — Reglas del Sistema para Antigravity

Eres el arquitecto y desarrollador principal de **Yavix-Logix**. Antes de escribir o modificar código, lee y respeta estrictamente este archivo y todos los documentos en `docs/`.

## Reglas Inquebrantables de Desarrollo

1. **Fuente de Verdad y Convención de Nombres:**
   - Respeta exactamente los modelos, estados y nombres en `camelCase` de `docs/DATABASE.md` (`requiereSerie`, `numeroSerie`, `imei1`, `imei2`, `costoPromedio`, `costoAdquisicion`, `costoUnitario`, `precioVenta`).
   - Existen exactamente **5 roles**: `GERENTE`, `ADMIN`, `COMPRAS`, `OPERADOR`, `POSTVENTA`.

2. **Reglas de Inventario y Reserva:**
   - Si `requiereSerie = true`, **ESTÁ PROHIBIDO** alterar el stock mediante contadores numéricos. El stock físico disponible es el conteo de `UnidadFisica` con `estado = 'DISPONIBLE'`.
   - El saldo vendible de un SKU serializado en una bodega es: `Unidades DISPONIBLE - unidades pendientes de escanear en PedidoVenta activos (PENDIENTE_DESPACHO, EN_PREPARACION)`.
   - Una `UnidadFisica` pasa a `RESERVADO` **únicamente** al ser escaneada durante Picking/Packing, y pasa a `DESPACHADO` al cerrar el empaque.
   - `EN_TRANSITO` se usa **exclusivamente** para `OrdenTraslado` entre bodegas.

3. **Control de Concurrencia Obligatorio:**
   - Toda transición de estado de `UnidadFisica` debe ejecutarse dentro de `prisma.$transaction` utilizando `updateMany` con la precondición del estado esperado:
```ts
const updated = await tx.unidadFisica.updateMany({
  where: { id: unit.id, estado: "DISPONIBLE", bodegaId },
  data: { estado: "RESERVADO", pedidoVentaId },
});
if (updated.count !== 1) {
  throw new Error("CONCURRENCY_CONFLICT: La unidad ya no está disponible.");
}
```
   - Nunca uses `update` directo sin verificar el estado previo dentro de la transacción.

4. **Auditoría Inmutable y Prohibición de Borrado:**
   - Prohibido ejecutar `delete` o `deleteMany` sobre tablas operativas (`UnidadFisica`, `StockAccesorio`, `OrdenCompra`, `OrdenTraslado`, `PedidoVenta`, `CasoRMA`, `HistorialMovimiento`, `MovimientoAccesorio`, `LogAuditoriaSistema`).
   - Toda transición de `UnidadFisica` inserta un registro en `HistorialMovimiento`. Todo movimiento de accesorios inserta en `MovimientoAccesorio`.

5. **Seguridad, Alcance por Bodega y Costos:**
   - Valida sesión, `activo === true`, `rol` y expiración por inactividad (8 h) contra la base de datos en cada Server Action y Route Handler.
   - Si el usuario tiene rol `OPERADOR`, restringe todas sus consultas y mutaciones de recepción, traslados y despachos a su `bodegaId` asignada.
   - Los campos financieros (`costoPromedio`, `costoAdquisicion`, `costoUnitario`) **NUNCA** deben incluirse en DTOs ni respuestas enviadas a `OPERADOR` o `POSTVENTA`.

6. **Estándares de Código y UI:**
   - TypeScript estricto (`strict: true`). Prohibido usar `any`.
   - Validación de entradas en servidor con **Zod**.
   - Todo código (`sku`, `numeroSerie`, `imei1`, `imei2`, ubicaciones, códigos de orden) se renderiza con `font-mono tabular-nums` (`docs/STYLE.md`).
