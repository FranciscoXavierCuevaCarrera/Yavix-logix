# Plan de Implementación por Fases (PLAN) — Yavix-Logix

## Fase 1: Fundaciones, Base de Datos y Autenticación
- [x] **1A:** Inicializar Next.js 16 + TypeScript estricto + Tailwind v4 + Shadcn/UI + Prisma 7.
- [x] **1A:** Aplicar `prisma/schema.prisma`, configurar `.env.example` y crear `prisma/seed.ts` bloqueado en producción.
- [x] **1B:** Implementar Auth.js v5 (`src/auth.ts`, `src/auth.config.ts`) + `src/middleware.ts` + `requireAuth`/`requirePageAuth` (`src/lib/auth-guard.ts`) con validación en PostgreSQL (`activo`, `rol`, `lastActivityAt` 8 h y `bodegaId` para `OPERADOR`).
- [x] **1B:** Construir layout dinámico por rol (`src/components/layout/sidebar.tsx`, `src/components/layout/modulos.ts`), helpers de `LogAuditoriaSistema` (`src/lib/audit.ts`) y componentes de badges de los 5 enums (`src/components/badges/`).

## Fase 2: Administración, Catálogo y Compras (Bloque 1)
- [x] **2A:** Gestión de bodegas, ubicaciones (`A-01-N2`), usuarios y visor de `LogAuditoriaSistema` en `/admin` y `/admin/auditoria` (`src/actions/admin.actions.ts`).
- [x] **2A:** Reconciliación de `/catalogo` (`src/app/(dashboard)/catalogo/`) y `/compras` (`src/app/(dashboard)/compras/`) sobre PostgreSQL + Prisma 7 (`src/actions/compras.actions.ts`), ocultando costos a `OPERADOR` y `POSTVENTA` y auditando en `LogAuditoriaSistema`.
- [x] **2B:** Ciclo de `OrdenCompra` y `DetalleOrdenCompra` (`BORRADOR` -> `APROBADA` / `CANCELADA`) en `src/actions/compras.actions.ts`, `/compras`, `/compras/nueva` y `/compras/[id]` con `prisma.$transaction`, validación Zod y modo solo lectura para `GERENTE`.

## Fase 3: Recepción Física, Inventario y Traslados (Bloque 2)
- [x] **3A:** Implementar desbloqueo de audio (`Web Audio API`) y escaneo HID (`BarcodeScannerInput`) en `/recepcion` (`src/app/(dashboard)/recepcion/`).
- [x] **3A:** Recepción atómica de `OrdenCompra` (`APROBADA` / `PARCIAL` -> `PARCIAL` / `COMPLETADA`) en `src/actions/recepcion.actions.ts`: crea `UnidadFisica` en `DISPONIBLE` (previniendo series/IMEIs duplicados), actualiza `StockAccesorio` + `costoPromedio` ponderado + `MovimientoAccesorio` + `HistorialMovimiento` + `LogAuditoriaSistema`.
- [x] **3B:** Buscador `/inventario` (`src/app/(dashboard)/inventario/` y `src/actions/inventario.actions.ts`) por `numeroSerie`/`imei1`/`imei2`, kardex inmutable, ocultamiento de costos por rol, aislamiento por `bodegaId` para `OPERADOR`, `BAJA_MANUAL` y `AJUSTE` de stock auditados (`GERENTE`/`ADMIN`).
- [x] **3B:** Flujo de `OrdenTraslado` (`PENDIENTE` -> `EN_TRANSITO` -> `RECIBIDA` / `CANCELADA`) en `/traslados` (`src/actions/traslados.actions.ts`) con control de concurrencia (`updateMany` + `count === 1`), aislamiento por `bodegaId` para `OPERADOR` y solo lectura para `GERENTE`.

## Fase 4: Pedidos Manuales y Despacho (Bloque 3)
- [x] **4A:** Creación y cancelación atómica de `PedidoVenta` y `DetallePedido` en `/pedidos`, `/pedidos/nuevo` y `src/actions/pedidos.actions.ts`, validando saldo vendible en `bodegaId`, reservando `StockAccesorio.cantidadReservada` y modo solo lectura para `GERENTE`.
- [x] **4B:** Picking & Packing en `/despachos` (`src/app/(dashboard)/despachos/` y `src/actions/despachos.actions.ts`) con `BarcodeScannerInput`, alertas sonoras, minimización LOPDP (sin `clienteDocumento` ni costos), aislamiento por `bodegaId`, reserva/despacho atómico (`DISPONIBLE` -> `RESERVADO` -> `DESPACHADO`), descuento de `StockAccesorio` y cálculo de `fechaFinGarantiaCliente`.

## Fase 5: Postventa y Garantías (RMA — Bloque 3)
- [x] **5:** Consulta de vigencia de garantía cliente/proveedor por serie/IMEI y apertura de `CasoRMA` en `/rma` (`src/app/(dashboard)/rma/` y `src/actions/rma.actions.ts`).
- [x] **5:** Flujo completo de diagnóstico (`EN_DIAGNOSTICO`), envío a proveedor (`ENVIADO_PROVEEDOR`), rechazo/devolución física (`DEVUELTO_CLIENTE`), nota de crédito (`RESUELTO_NOTA_CREDITO` + `BAJA_RMA`) y reemplazo (`RESUELTO_REEMPLAZO` + `BAJA_RMA` + garantía >= 90 días), con solo lectura para `GERENTE`.

## Fase 6: Reportes Gerenciales Bajo Demanda (Bloque 3)
- [x] **6:** Centro `/reportes` (`src/app/(dashboard)/reportes/` y `src/actions/reportes.actions.ts`) exclusivo `GERENTE`, conectado a agregaciones en tiempo real sobre PostgreSQL (R1–R5), con respeto a `puedeVerCostos` y exportación CSV auditada en `LogAuditoriaSistema`.
- [x] **6:** Exportación binaria `.xlsx` (`exceljs`) y `.pdf` (`@react-pdf/renderer`) vía `src/app/api/reportes/export/route.ts`, `src/lib/pdf/reporte-pdf.tsx` y `src/app/(dashboard)/reportes/reportes-client.tsx` (protegida para `GERENTE`, con respeto a `puedeVerCostos` y auditoría `EXPORTAR_REPORTE`).

## Fase 7: Endurecimiento, Concurrencia y LOPDP
- [ ] **7:** Pruebas automatizadas de concurrencia sobre escaneo simultáneo (`updateMany` + `count === 1`) y suite E2E.
- [x] **7:** Acción de anonimización LOPDP en `/admin` (`anonimizarPedidoLopdpAction` en `src/actions/admin.actions.ts`, `src/components/admin/lopdp-panel.tsx` y pestaña `Privacidad LOPDP` en `src/app/(dashboard)/admin/page.tsx`), exclusiva para `ADMIN`, transaccional y auditada en `LogAuditoriaSistema` (`ANONIMIZAR_PII` sin PII original).
