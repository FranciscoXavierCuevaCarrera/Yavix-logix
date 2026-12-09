# Playbook de Prompts para Antigravity (PROMPTS) — Yavix-Logix

Copia y pega estos prompts de forma secuencial al trabajar con **Antigravity** para construir Yavix-Logix respetando toda la documentación de `docs/`.

---

## Prompt 0: Contexto Inicial (Ejecutar al iniciar cada sesión)
Lee atentamente todos los archivos ubicados dentro de `docs/`: `AGENTS.md`, `SPEC.md`, `ARCHITECTURE.md`, `DATABASE.md`, `REPORTS.md`, `SECURITY_AND_PRIVACY.md`, `STYLE.md` y `PLAN.md`. Confirma que comprendes los 5 roles del sistema (`GERENTE`, `ADMIN`, `COMPRAS`, `OPERADOR`, `POSTVENTA`), el inventario híbrido (serializado y accesorios), el aislamiento de costos para operadores y postventa, los pedidos manuales y el flujo de RMA con retorno al proveedor antes de escribir código.

---

## Prompt 1: Fase 1 — Cimientos, Base de Datos y Autenticación
Ejecuta la **Fase 1** de `docs/PLAN.md`. Inicializa el proyecto Next.js 15 con TypeScript estricto, Tailwind CSS y Shadcn/UI. Configura Prisma usando exactamente el esquema de `docs/DATABASE.md` en `prisma/schema.prisma`. Crea `prisma/seed.ts` con los 5 usuarios de prueba (uno por cada rol), 2 bodegas con ubicaciones, 2 proveedores, 4 productos serializados y 2 accesorios. Configura Auth.js v5 (`src/lib/auth.ts`), la matriz RBAC (`src/lib/permissions.ts`) según `docs/SECURITY_AND_PRIVACY.md` y el layout principal con sidebar filtrado por rol. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 2: Fase 2 — Catálogo Maestro, Proveedores e Inventario Híbrido
Ejecuta la **Fase 2** de `docs/PLAN.md`. Construye los módulos `/catalogo` (SKUs y Proveedores), gestión de bodegas/ubicaciones e `/inventario` (stock por bodega y buscador global instantáneo por `numeroSerie` o `imei` que despliegue la línea de tiempo completa de `HistorialMovimiento`). Aplica `docs/STYLE.md` (fuentes `font-mono` para códigos y badges estandarizados) y garantiza mediante DTOs en servidor que `OPERADOR` y `POSTVENTA` nunca reciban costos. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 3: Fase 3 — Abastecimiento (Compras) y Recepción por Escaneo
Ejecuta la **Fase 3** de `docs/PLAN.md`. Implementa el componente reutilizable `<BarcodeScannerInput />` según `docs/ARCHITECTURE.md` y `docs/STYLE.md` (auto-focus, captura por `Enter`, feedback visual y sonoro). Crea el módulo `/compras` para que `COMPRAS` y `ADMIN` creen Órdenes de Compra, y `/recepcion` para que `OPERADOR` reciba seriales y accesorios escaneando códigos. Valida unicidad global de seriales, actualiza el estado de la OC (`PARCIAL` / `COMPLETADA`) y guarda cada movimiento en `HistorialMovimiento` dentro de `prisma.$transaction`. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 4: Fase 4 — Traslados, Pedidos Manuales y Despacho (Picking/Packing)
Ejecuta la **Fase 4** de `docs/PLAN.md`. Implementa:
1. `/traslados`: movimiento de equipos entre bodegas con escaneo de salida (`EN_TRANSITO`) y confirmación de entrada (`DISPONIBLE`).
2. `/pedidos`: creación manual de pedidos de venta validando stock disponible en la bodega seleccionada.
3. `/despachos`: pantalla de Picking & Packing con escaneo obligatorio de cada serial físico empacado, bloqueando el cierre si falta un equipo o si el serial no corresponde al SKU o bodega del pedido. Al despachar, cambia el estado a `DESPACHADO` y calcula automáticamente `fechaFinGarantia`. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 5: Fase 5 — Postventa y Garantías con Retorno a Proveedor (RMA)
Ejecuta la **Fase 5** de `docs/PLAN.md`. Construye el módulo `/rma` para `POSTVENTA` y `ADMIN`. Al escanear el `numeroSerie` o `imei` de un cliente, muestra automáticamente los datos de venta, el proveedor original de esa unidad y si su garantía sigue vigente. Implementa el ciclo completo de `CasoRMA`: recepción (`EN_RMA_CLIENTE`), envío de retorno al proveedor (`EN_RMA_PROVEEDOR`) con guía de retorno, y resolución final por reemplazo físico (nuevo serial) o nota de crédito. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 6: Fase 6 — Centro de Reportes Gerenciales Bajo Demanda y Dashboard
Ejecuta la **Fase 6** de `docs/PLAN.md`. Construye `/reportes` y `/api/reports/export` exclusivamente para el rol `GERENTE` siguiendo `docs/REPORTS.md`. Implementa los 5 reportes gerenciales con filtros dinámicos, vista previa en tabla y exportación real a **Excel (.xlsx)** con `exceljs` y **PDF** con `@react-pdf/renderer`. Completa el Dashboard principal (`/`) con KPIs adaptados a cada rol. Marca las tareas completadas en `docs/PLAN.md`.

---

## Prompt 7: Auditoría Final de Seguridad y Calidad
Audita todo el código de Yavix-Logix contra `docs/AGENTS.md` y `docs/SECURITY_AND_PRIVACY.md`. Verifica que:
1. No existan tipos `any` en TypeScript.
2. Ningún endpoint o Server Action filtre costos a los roles `OPERADOR` o `POSTVENTA`.
3. Ningún rol distinto de `GERENTE` pueda acceder a `/reportes` o `/api/reports/export`.
4. No existan borrados físicos (`delete`) en tablas transaccionales.
5. Todas las transiciones de estado de `UnidadFisica` usen `prisma.$transaction` y escriban en `HistorialMovimiento`.
Corrige cualquier desviación detectada.
