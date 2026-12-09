# Plan de Implementación por Fases (PLAN) — Yavix-Logix

## Fase 1: Fundaciones, Base de Datos y Autenticación
- [x] **1A:** Inicializar Next.js 16 + TypeScript estricto + Tailwind v4 + Shadcn/UI + Prisma 7.
- [x] **1A:** Aplicar `prisma/schema.prisma`, configurar `.env.example` y crear `prisma/seed.ts` bloqueado en producción.
- [x] **1B:** Implementar Auth.js v5 + `requireAuth` con validación en BD (`activo`, `rol`, `lastActivityAt` 8 h y `bodegaId` para `OPERADOR`).
- [x] **1B:** Construir layout dinámico por rol, helpers de `LogAuditoriaSistema` y componentes de badges de los 5 enums.

## Fase 2: Administración, Catálogo y Compras
- [ ] **2A:** Gestión de bodegas, ubicaciones (`A-01-N2`), usuarios y visor de `LogAuditoriaSistema` en `/admin`.
- [ ] **2A:** CRUD de proveedores y productos en `/compras` (solo lectura para `GERENTE`).
- [ ] **2B:** Ciclo completo de `OrdenCompra` (`BORRADOR` -> `APROBADA` -> `PARCIAL` -> `COMPLETADA` / `CERRADA_PARCIAL` / `CANCELADA`).

## Fase 3: Recepción Física, Traslados e Inventario
- [ ] **3A:** Implementar `AudioUnlockButton`, `ScannerInput` HID y `CameraScanner` (`@yudiel/react-qr-scanner`).
- [ ] **3A:** Recepción de OC en `/recepcion` creando `UnidadFisica` en `DISPONIBLE` y actualizando `StockAccesorio` + `costoPromedio` ponderado + `MovimientoAccesorio`.
- [ ] **3B:** Flujo de `OrdenTraslado` (`PENDIENTE` -> `EN_TRANSITO` -> `RECIBIDA`) con control de concurrencia.
- [ ] **3B:** Buscador `/inventario` por serial/IMEI1/IMEI2/SKU, historial inmutable y `BAJA_MANUAL` (`GERENTE`/`ADMIN`).

## Fase 4: Pedidos Manuales y Despacho (Picking & Packing)
- [ ] **4A:** Creación de `PedidoVenta` validando saldo vendible en `bodegaId` y reservando `StockAccesorio.cantidadReservada`.
- [ ] **4B:** Picking & Packing en `/despachos` con `fechaInicioPreparacion`, escaneo atómico (`DISPONIBLE` -> `RESERVADO` -> `DESPACHADO`), `despachadoPorId` y cálculo de `fechaFinGarantiaCliente`.

## Fase 5: Postventa y Garantías (RMA)
- [ ] **5:** Consulta de vigencia de garantía cliente/proveedor y apertura de `CasoRMA`.
- [ ] **5:** Flujo de rechazo/devolución física (`DEVUELTO_CLIENTE`) y envío a proveedor (`EN_RMA_PROVEEDOR`, `fechaEnvioProveedor`).
- [ ] **5:** Cierre por reemplazo (garantía >= 90 días o saldo restante) o nota de crédito con `BAJA_RMA` automática y `fechaCierre`.

## Fase 6: Reportes Gerenciales Bajo Demanda
- [ ] **6:** Centro `/reportes` (exclusivo `GERENTE`) con R1, R2, R3, R4 y R5.
- [ ] **6:** Exportación `.xlsx` (`exceljs`) y `.pdf` (`@react-pdf/renderer`) auditada en `LogAuditoriaSistema`.

## Fase 7: Endurecimiento, Concurrencia y LOPDP
- [ ] **7:** Pruebas de concurrencia sobre escaneo simultáneo de un mismo serial (`updateMany` + `count === 1`).
- [ ] **7:** Verificación de ausencia total de costos y `clienteDocumento` en respuestas al `OPERADOR`.
- [ ] **7:** Verificación de alcance estricto por `bodegaId` y revocación inmediata de usuarios desactivados.
- [ ] **7:** Acción de anonimización LOPDP en `/admin` + compilación limpia (`tsc --noEmit` y `npm run build`).
