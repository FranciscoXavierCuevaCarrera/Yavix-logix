# Especificación de Reportes Gerenciales (REPORTS) — Yavix-Logix

## 1. Reglas Generales del Módulo (`/reportes`)
- **Acceso exclusivo:** Rol `GERENTE` (verificado en servidor por `requireAuth(["GERENTE"])`).
- **Generación bajo demanda:** El gerente selecciona filtros (rango de fechas, bodega, proveedor, categoría), previsualiza en tabla paginada y descarga en **Excel (`.xlsx`)** o **PDF (`.pdf`)** vía `/api/reportes/[tipo]`.
- **Auditoría obligatoria:** Cada descarga registra automáticamente una fila en `LogAuditoriaSistema` (`modulo: "REPORTES"`, `accion: "EXPORTAR_REPORTE"`, `detalleJson: { tipo, formato, filtros, totalRegistros }`).

---

## 2. Catálogo de los 5 Reportes

### R1. Inventario Valorizado y Stock por Bodega
- **Filtros:** `bodegaId`, `categoria`, `soloBajoMinimo` (`Boolean`).
- **Columnas:** `sku`, `nombre`, `marca`, `tipo` (`Serializado` / `Accesorio`), `bodega`, `stockDisponible`, `stockReservado`, `stockEnTransito`, `stockMinimo`, `estadoAlerta`, `costoUnitarioRef`, `valorTotal`.
- **Reglas de Cálculo:**
  - **Equipos Serializados (`requiereSerie = true`):**
    - `stockDisponible`: `COUNT(UnidadFisica WHERE estado = 'DISPONIBLE')`
    - `stockReservado`: `COUNT(UnidadFisica WHERE estado = 'RESERVADO')`
    - `stockEnTransito`: `COUNT(UnidadFisica WHERE estado = 'EN_TRANSITO')`
    - `valorTotal`: `SUM(costoAdquisicion)` real de todas las `UnidadFisica` en estado `DISPONIBLE`, `RESERVADO` y `EN_TRANSITO`.
    - `costoUnitarioRef`: `valorTotal / (stockDisponible + stockReservado + stockEnTransito)`.
  - **Accesorios (`requiereSerie = false`):**
    - `stockDisponible`: `StockAccesorio.cantidadDisponible`
    - `stockReservado`: `StockAccesorio.cantidadReservada`
    - `stockEnTransito`: suma de cantidades en `OrdenTraslado` activas (`EN_TRANSITO`) con `bodegaOrigenId` o `bodegaDestinoId`.
    - `costoUnitarioRef`: `Producto.costoPromedio` (actualizado por promedio ponderado en cada recepción de OC).
    - `valorTotal`: `(cantidadDisponible + cantidadReservada) * costoPromedio`.

### R2. Compras, Recepciones y Cumplimiento de Proveedores
- **Filtros:** Rango de `createdAt`, `proveedorId`, `bodegaDestinoId`, `estado` (`OrdenCompra`).
- **Columnas:** `codigoOC`, `fechaCreacion`, `proveedor`, `bodegaDestino`, `estado`, `unidadesOrdenadas`, `unidadesRecibidas`, `porcentajeCumplimiento`, `montoTotalOrdenado`, `montoRecibido`.
- **Métricas de Cabecera:** Total invertido en el periodo, % de recepción completa y listado de OC con cierre parcial (`CERRADA_PARCIAL`).

### R3. Despachos, Ventas y SLA de Preparación
- **Filtros:** Rango de `fechaDespacho`, `bodegaId`, `despachadoPorId`, `transportista`.
- **Columnas:** `codigoPedido`, `fechaCreacion`, `fechaInicioPreparacion`, `fechaDespacho`, `tiempoPreparacionMinutos`, `tiempoTotalHoras`, `bodega`, `operadorResponsable` (`despachadoPor.nombre`), `transportista`, `guiaEnvio`, `totalUnidades`, `montoVenta`, `costoMercaderia`, `margenBruto`.
- **Reglas de Cálculo:**
  - `tiempoPreparacionMinutos`: `fechaDespacho - fechaInicioPreparacion` (si ambos existen).
  - `costoMercaderia`: suma de `costoAdquisicion` de las unidades serializadas despachadas en el pedido + `cantidad * costoPromedio` de accesorios.

### R4. Garantías, Tasas de Falla y RMA a Proveedor
- **Filtros:** Rango de `createdAt`, `proveedorId`, `marca`, `estado` (`EstadoRMA`).
- **Columnas:** `codigoRMA`, `numeroSerie`, `sku`, `marca`, `proveedor`, `estado`, `garantiaClienteVigente`, `garantiaProveedorVigente`, `fechaIngreso`, `fechaEnvioProveedor`, `fechaCierre`, `fechaEntregaCliente`, `diasEnProceso`.
- **Reglas de Cálculo:**
  - `diasEnProceso`: si `fechaCierre` existe, `(fechaCierre - createdAt)` en días; si el caso sigue abierto, `(NOW() - createdAt)`.
  - **KPIs de Cabecera:** Tasa de falla por marca/proveedor (`RMAs / Unidades recibidas`), tiempo promedio de resolución y unidades dadas de baja por RMA.

### R5. Auditoría de Movimientos y Trazabilidad Completa
- **Filtros:** Rango de fechas, `numeroSerie` / `sku`, `usuarioId`, `accion`, `tipoLog` (`Seriales` | `Accesorios` | `Sistema`).
- **Fuentes:**
  - Pestaña 1 (`HistorialMovimiento`): trazabilidad completa por unidad serializada.
  - Pestaña 2 (`MovimientoAccesorio`): ingresos, reservas, despachos y traslados de accesorios.
  - Pestaña 3 (`LogAuditoriaSistema`): exportaciones de reportes, cambios de rol/usuarios, modificaciones de precios/costos, bajas manuales y anonimizaciones LOPDP.
