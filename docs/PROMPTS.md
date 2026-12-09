# Prompts Atómicos de Ejecución para Antigravity — Yavix-Logix

Ejecuta **un sub-prompt a la vez**. Verifica que compile (`npm run build` / `tsc --noEmit`) y valida manualmente antes de pasar al siguiente.

---

### Sub-Fase 1A: Proyecto Base, Prisma 7 y Seed Seguro
> Lee `AGENTS.md`, `docs/ARCHITECTURE.md` y `docs/DATABASE.md`.
> 1. Inicializa Next.js 16 (App Router, TypeScript `strict: true`, Tailwind CSS v4, Shadcn/UI) y Prisma ORM 7.
> 2. Crea `.env.example`, `prisma/schema.prisma` (exactamente según `docs/DATABASE.md`) y `src/lib/prisma.ts`.
> 3. Crea `prisma/seed.ts` con guarda estricta `NODE_ENV !== "production"` que cargue 2 bodegas (`BOD-UIO-01`, `BOD-GYE-01`), ubicaciones (`A-01-N1`, `A-01-N2`), 5 usuarios (uno por rol, asignando `bodegaId` al `OPERADOR`), 2 proveedores y 4 productos (2 serializados y 2 accesorios).
> 4. Ejecuta la migración inicial y verifica que `npx prisma db seed` corra sin errores.

### Sub-Fase 1B: Auth.js v5, Guard contra BD y Layout RBAC
> Lee `AGENTS.md` y `docs/SECURITY_AND_PRIVACY.md`.
> 1. Configura Auth.js v5 con Credentials Provider y bcrypt.
> 2. Implementa `src/lib/auth-guard.ts` (`requireAuth(allowedRoles)`) que valide en PostgreSQL `activo === true`, `rol` actual y timeout de inactividad de 8 horas (`lastActivityAt`), además de exigir `bodegaId` para `OPERADOR`.
> 3. Crea `/login`, `src/lib/audit.ts` (`logSistema`), `src/components/badges/` con los badges de los 5 enums de `docs/STYLE.md`, y el layout `(dashboard)` con navegación dinámica por rol.

### Sub-Fase 2A: Catálogo, Proveedores y Administración (`/compras`, `/admin`)
> Lee `docs/SPEC.md` y `docs/SECURITY_AND_PRIVACY.md`.
> 1. Construye CRUD de Bodegas/Ubicaciones y gestión de Usuarios/Roles en `/admin` (registrando cambios en `LogAuditoriaSistema`, con pestaña de auditoría para `ADMIN`/`GERENTE`).
> 2. Construye CRUD de Proveedores y Catálogo Maestro (`Producto`) en `/compras`, restringiendo la vista de `GERENTE` a solo lectura y registrando cambios de `costoPromedio`/`precioVenta` en `LogAuditoriaSistema`.

### Sub-Fase 2B: Órdenes de Compra (`/compras/ordenes`)
> Lee `docs/SPEC.md` (sección 3.1) y `docs/DATABASE.md`.
> 1. Implementa el flujo completo de `OrdenCompra`: crear en `BORRADOR`, aprobar (`APROBADA`), cerrar parcialmente (`CERRADA_PARCIAL`) o cancelar (`CANCELADA`), accesible para `COMPRAS` y `ADMIN` (`GERENTE` solo lectura).
> 2. Genera códigos correlativos `OC-YYYY-NNNN` en transacción y agrega los badges de `EstadoOrdenCompra`.

### Sub-Fase 3A: Componentes de Escáner, Audio Unlock y Recepción Física (`/recepcion`)
> Lee `docs/STYLE.md` (sección 4), `docs/SPEC.md` (sección 3.1) y `AGENTS.md`.
> 1. Crea `src/lib/sound.ts` y los componentes `AudioUnlockButton` ("Iniciar turno"), `ScannerInput` (HID Zero-Mouse) y `CameraScanner` usando `@yudiel/react-qr-scanner`.
> 2. Implementa `/recepcion` filtrando OC en estado `APROBADA` o `PARCIAL` únicamente para la `bodegaId` del `OPERADOR` (o todas para `ADMIN`).
> 3. Al recibir serializados: valida unicidad `(productoId, numeroSerie)` y `imei1`/`imei2`, crea `UnidadFisica` en `DISPONIBLE` con `costoAdquisicion` y `fechaFinGarantiaProveedor`, y registra `HistorialMovimiento`.
> 4. Al recibir accesorios: actualiza `StockAccesorio.cantidadDisponible`, recalcula `Producto.costoPromedio` ponderado y registra `MovimientoAccesorio`.

### Sub-Fase 3B: Traslados entre Bodegas (`/traslados`) y Consulta de Inventario (`/inventario`)
> Lee `docs/SPEC.md` (secciones 2.2 y 3.2) y `AGENTS.md`.
> 1. Implementa `/traslados`: creación de `OrdenTraslado` (`PENDIENTE`), despacho desde bodega origen escaneando seriales (`DISPONIBLE` -> `EN_TRANSITO` con `updateMany` y `count === 1`) o descontando accesorios, y recepción en bodega destino (`EN_TRANSITO` -> `DISPONIBLE` en la nueva `bodegaId`/`ubicacionId`).
> 2. Implementa `/inventario`: búsqueda rápida por `numeroSerie`, `imei1`, `imei2` o `sku`, timeline de `HistorialMovimiento`, filtrado de costos según rol (`sanitize-dto.ts`) y acción de `BAJA_MANUAL` exclusiva para `GERENTE`/`ADMIN` con registro en `LogAuditoriaSistema`.

### Sub-Fase 4A: Pedidos Manuales y Reserva Lógica (`/pedidos`)
> Lee `docs/SPEC.md` (sección 3.3) y `AGENTS.md`.
> 1. Construye `/pedidos` para `ADMIN`, `COMPRAS` y `GERENTE`.
> 2. Al crear un pedido en `PENDIENTE_DESPACHO`, valida saldo vendible en `bodegaId`:
>    - Serializados: `COUNT(DISPONIBLE) - pendientesEnPedidosActivos >= cantidad`.
>    - Accesorios: mueve `cantidad` de `cantidadDisponible` a `cantidadReservada` atómicamente y registra `MovimientoAccesorio`.
> 3. Si el pedido se cancela antes del despacho, libera las unidades `RESERVADO` a `DISPONIBLE` y revierte `cantidadReservada` en accesorios.

### Sub-Fase 4B: Picking, Packing y Despacho (`/despachos`)
> Lee `docs/SPEC.md` (sección 3.3), `docs/SECURITY_AND_PRIVACY.md` y `AGENTS.md`.
> 1. Construye `/despachos` filtrado por `bodegaId` para `OPERADOR` (ocultando costos, precios y `clienteDocumento`).
> 2. Al iniciar preparación: pasa pedido a `EN_PREPARACION` y guarda `fechaInicioPreparacion`.
> 3. Al escanear cada serial: ejecuta `updateMany` en transacción verificando `estado: "DISPONIBLE"` y `bodegaId` (`count === 1`) para pasarlo a `RESERVADO` (`pedidoVentaId`).
> 4. Al confirmar despacho con `transportista` y `guiaEnvio`: cambia seriales de `RESERVADO` a `DESPACHADO` calculando `fechaFinGarantiaCliente`, descuenta `cantidadReservada` en accesorios, y marca el pedido `DESPACHADO` con `fechaDespacho` y `despachadoPorId`.

### Sub-Fase 5: Postventa y Garantías RMA (`/postventa`)
> Lee `docs/SPEC.md` (sección 3.4) y `docs/DATABASE.md`.
> 1. Implementa búsqueda por `numeroSerie`, `imei1` o `imei2` mostrando `garantiaClienteVigente` y `garantiaProveedorVigente`.
> 2. Implementa apertura de `CasoRMA` (`RECIBIDO_CLIENTE` -> `EN_DIAGNOSTICO`), rechazo con devolución física (`RECHAZADO` -> `DEVUELTO_CLIENTE` con `fechaEntregaCliente`) y retorno a proveedor (`ENVIADO_PROVEEDOR`, `fechaEnvioProveedor`, `guiaRetornoProv`).
> 3. Implementa cierre `RESUELTO_REEMPLAZO` (baja automática `BAJA_RMA` del equipo original + entrega de reemplazo con garantía igual al mayor entre saldo restante o 90 días) y `RESUELTO_NOTA_CREDITO` (`BAJA_RMA` + `fechaCierre`).

### Sub-Fase 6: Centro de Reportes Gerenciales (`/reportes`)
> Lee `docs/REPORTS.md` y `docs/SECURITY_AND_PRIVACY.md`.
> 1. Crea `/reportes` (exclusivo `GERENTE`) con filtros y previsualización para R1, R2, R3, R4 y R5 respetando las fórmulas de valorización (`costoAdquisicion` real en serializados y `costoPromedio` en accesorios), SLA (`fechaInicioPreparacion`, `despachadoPorId`) y días de RMA (`fechaCierre`).
> 2. Implementa `/api/reportes/[tipo]` con exportación real en `.xlsx` (`exceljs`) y `.pdf` (`@react-pdf/renderer`), registrando cada descarga en `LogAuditoriaSistema`.

### Sub-Fase 7: Endurecimiento de Seguridad, Concurrencia y LOPDP
> Realiza una auditoría completa del código en `src/` y corrige cualquier brecha:
> 1. **Concurrencia:** Verifica que todas las transiciones de `UnidadFisica` (picking, despacho, traslados, RMA, bajas) y reservas de `StockAccesorio` usen `prisma.$transaction` + `updateMany` con precondición verificando `count === 1`. Escribe pruebas de integración simulando dos peticiones paralelas sobre el mismo `numeroSerie` confirmando que una tiene éxito y la otra falla limpiamente.
> 2. **Datos Personales (PII) y Costos para `OPERADOR` y `POSTVENTA`:** Inspecciona las respuestas HTML/RSC y Server Actions accesibles por `OPERADOR` y `POSTVENTA`. Verifica que jamás se expongan `costoPromedio`, `costoAdquisicion`, `costoUnitario` ni `clienteDocumento` al `OPERADOR`.
> 3. **Alcance por Bodega y Sesiones:** Verifica que un `OPERADOR` no pueda operar sobre otra `bodegaId` manipulando IDs y que desactivar un usuario en BD corte su acceso inmediatamente.
> 4. **LOPDP:** Implementa en `/admin` la acción de anonimización de PII (`clienteAnonimizado = true`) para pedidos con garantía expirada y plazo legal cumplido, registrando el evento en `LogAuditoriaSistema`.
> 5. Ejecuta `npx tsc --noEmit` y `npm run build` confirmando cero errores.
