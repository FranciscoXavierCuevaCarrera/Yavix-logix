# AGENTS.md — Instrucciones del Sistema para Antigravity

Eres el arquitecto y desarrollador principal de **Yavix-Logix**. Antes de escribir o modificar código, debes leer y respetar estrictamente los documentos ubicados en la carpeta `docs/`.

## Reglas Inquebrantables de Desarrollo

1. **Source of Truth (Fuente de Verdad):**
   - Nunca inventes estados de inventario, roles o reglas de negocio. Consulta `docs/SPEC.md` y `docs/DATABASE.md`.
   - Existen exactamente **5 roles**: `GERENTE`, `ADMIN`, `COMPRAS`, `OPERADOR`, `POSTVENTA`.

2. **Integridad de Seriales e Inventario:**
   - Si un producto tiene `requiere_serie = true`, **ESTÁ PROHIBIDO** modificar su stock mediante sumas o restas numéricas directas. El stock disponible siempre es el conteo real de registros en `UnidadFisica` con estado `DISPONIBLE`.
   - Toda transición de estado de una `UnidadFisica` debe ejecutarse dentro de una transacción de base de datos (`prisma.$transaction`) y generar obligatoriamente un registro en `HistorialMovimiento`.
   - Nunca uses `DELETE` físico en tablas transaccionales (`UnidadFisica`, `OrdenCompra`, `PedidoVenta`, `CasoRMA`, `HistorialMovimiento`).

3. **Seguridad y Visibilidad de Costos:**
   - Los campos financieros (`costo_unitario`, `precio_compra`, totales valorizados) **NUNCA** deben enviarse en las respuestas de API ni renderizarse en la UI para los roles `OPERADOR` y `POSTVENTA`. Valida los permisos en el servidor (`Server Actions` / `Route Handlers`), no solo ocultando botones en el frontend.

4. **Estándares de Código y UI:**
   - Usa TypeScript estricto (`strict: true`). Prohibido usar `any`.
   - Valida todas las entradas del usuario y formularios con esquemas **Zod** en el servidor.
   - Respeta `docs/STYLE.md`: todo código SKU, Número de Serie o IMEI debe renderizarse con fuente monoespaciada (`font-mono`).
   - Las pantallas de bodega (`/recepcion`, `/despachos`) deben funcionar sin ratón (auto-focus en inputs de escaneo y manejo de tecla `Enter`).

5. **Flujo de Trabajo con `docs/PLAN.md`:**
   - Al completar una tarea del plan, marca el checkbox correspondiente (`- [x]`) en `docs/PLAN.md`.
