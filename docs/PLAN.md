# Plan de Implementación (PLAN) — Yavix-Logixx

## Fase 1: Cimientos, Base de Datos y Seguridad Base
- [ ] Inicializar proyecto Next.js 15 con TypeScript estricto, Tailwind CSS y Shadcn/UI.
- [ ] Configurar PostgreSQL y crear `prisma/schema.prisma` siguiendo `docs/DATABASE.md`.
- [ ] Ejecutar migración inicial y crear `prisma/seed.ts` con usuarios de los 5 roles, bodegas, proveedores y productos de prueba.
- [ ] Configurar Auth.js v5 (`src/lib/auth.ts`) y matriz de permisos RBAC (`src/lib/permissions.ts`).
- [ ] Crear layout principal del dashboard con navegación lateral filtrada por rol.

## Fase 2: Catálogo Maestro, Proveedores e Inventario Híbrido
- [ ] Implementar CRUD de Proveedores y Productos (SKUs serializados y accesorios).
- [ ] Implementar gestión de Bodegas y Ubicaciones físicas (`BODEGA-PASILLO-ESTANTE-NIVEL`).
- [ ] Construir vista de `/inventario` con filtros por bodega/categoría y DTOs seguros sin costos para `OPERADOR` y `POSTVENTA`.
- [ ] Crear buscador global instantáneo por `numeroSerie` o `imei` con línea de tiempo de `HistorialMovimiento`.

## Fase 3: Abastecimiento (Compras) y Recepción por Escaneo
- [ ] Desarrollar componente reutilizable `<BarcodeScannerInput />` con auto-focus, captura por `Enter` y feedback visual/sonoro.
- [ ] Implementar módulo `/compras` para creación y seguimiento de Órdenes de Compra (`COMPRAS`, `ADMIN`).
- [ ] Implementar módulo `/recepcion` para ingreso físico de seriales y accesorios contra Orden de Compra (`OPERADOR`, `ADMIN`).
- [ ] Garantizar validación de unicidad global de seriales y actualización automática del estado de la OC (`PARCIAL` / `COMPLETADA`).

## Fase 4: Traslados, Pedidos Manuales y Despacho (Picking/Packing)
- [ ] Construir módulo `/traslados` entre bodegas con escaneo de salida y recepción.
- [ ] Construir módulo `/pedidos` para registro manual de ventas validando disponibilidad en bodega.
- [ ] Construir pantalla de Picking & Packing en `/despachos` con escaneo obligatorio de cada serial empacado.
- [ ] Automatizar cambio a `DESPACHADO`, registro de guía de envío y cálculo de `fechaFinGarantia`.

## Fase 5: Postventa y Garantías (RMA a Proveedor)
- [ ] Construir módulo `/rma` con buscador por serial/IMEI y validación automática de garantía vigente y proveedor original.
- [ ] Implementar apertura de `CasoRMA` (`RECIBIDO_CLIENTE` -> `EN_DIAGNOSTICO`).
- [ ] Implementar envío de retorno al proveedor original (`EN_RMA_PROVEEDOR`) con guía de retorno.
- [ ] Implementar cierre de RMA por reemplazo de equipo (vinculando nuevo serial) o nota de crédito.

## Fase 6: Centro de Reportes Gerenciales Bajo Demanda y Pulido Final
- [ ] Implementar `src/lib/services/reports.service.ts` para los 5 reportes especificados en `docs/REPORTS.md`.
- [ ] Construir generadores de exportación en **Excel (.xlsx)** con `exceljs` y **PDF** con `@react-pdf/renderer`.
- [ ] Construir interfaz `/reportes` con filtros dinámicos, vista previa en tabla y descarga exclusiva para el rol `GERENTE`.
- [ ] Construir Dashboard principal (`/`) con KPIs específicos por rol.
- [ ] Ejecutar auditoría final de seguridad RBAC, pruebas de concurrencia y actualización de `README.md`.
