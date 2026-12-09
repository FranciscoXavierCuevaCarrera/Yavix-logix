# Especificación Funcional (SPEC) — Yavix-Logix

## 1. Visión General
**Yavix-Logix** es un sistema web para gestionar la logística de una tienda de equipos electrónicos: compras a proveedores, recepción física por escaneo, traslados entre bodegas, pedidos manuales de clientes, empaque/despacho, postventa con RMA hacia proveedores y reportes gerenciales bajo demanda.

## 2. Catálogo e Inventario Híbrido

### 2.1 Clasificación de Productos (`Producto`)
- **Equipos Serializados (`requiereSerie = true`):** Celulares, laptops, consolas, monitores. Cada unidad física tiene `numeroSerie` (único por `productoId`), `imei1` opcional (único global) e `imei2` opcional (único global, para equipos Dual-SIM).
- **Accesorios / Consumibles (`requiereSerie = false`):** Cables, cargadores, fundas. Se controlan mediante `StockAccesorio` (`cantidadDisponible` y `cantidadReservada`) por `bodegaId`.

### 2.2 Estados de `UnidadFisica`
1. `DISPONIBLE`: En estantería de bodega, lista para venta o traslado.
2. `RESERVADO`: Escaneada y asignada a un `PedidoVenta` en preparación (Picking/Packing).
3. `EN_TRANSITO`: Despachada desde una bodega origen en una `OrdenTraslado`, pendiente de recepción en bodega destino.
4. `DESPACHADO`: Entregada al cliente final. Activa `fechaFinGarantiaCliente`.
5. `EN_RMA_CLIENTE`: Recibida por Postventa desde el cliente para evaluación de garantía.
6. `EN_RMA_PROVEEDOR`: Enviada de retorno al proveedor original para reemplazo o nota de crédito.
7. `DEVUELTO_CLIENTE`: Equipo devuelto al cliente tras rechazo de garantía o diagnóstico sin cobertura.
8. `BAJA`: Unidad retirada definitivamente del inventario (por cierre aprobado de RMA o por baja manual autorizada por `GERENTE`/`ADMIN`).

### 2.3 Estructura Multi-Bodega y Alcance Operativo
- Cada almacén (`Bodega`) tiene un código único (`BOD-UIO-01`) y ubicaciones físicas (`Ubicacion`) con formato `PASILLO-ESTANTE-NIVEL` (`A-01-N2`).
- **Alcance por Bodega:** Todo usuario con rol `OPERADOR` opera exclusivamente sobre los registros de su `bodegaId` asignada. `GERENTE`, `ADMIN`, `COMPRAS` y `POSTVENTA` tienen visibilidad multi-bodega.

## 3. Flujos Operativos Detallados

### 3.1 Abastecimiento y Recepción (`OrdenCompra`)
1. **Ciclo de Estados de OC:** `BORRADOR` -> `APROBADA` (aprobada por `COMPRAS` o `ADMIN`) -> `PARCIAL` (recepción incompleta) -> `COMPLETADA` | `CERRADA_PARCIAL` (cierre manual cuando el proveedor no entregará el saldo) | `CANCELADA`.
2. **Recepción Física (`OPERADOR` en su `bodegaId`):**
   - Selecciona una OC en estado `APROBADA` o `PARCIAL`.
   - **Serializados:** Escanea `numeroSerie` (y `imei1`/`imei2` si aplica) y selecciona `ubicacionId`. El sistema valida unicidad `(productoId, numeroSerie)` y crea la `UnidadFisica` directamente en estado `DISPONIBLE` con su `costoAdquisicion` y `fechaFinGarantiaProveedor = fechaIngreso + mesesGarantiaProveedor`.
   - **Accesorios:** Ingresa la cantidad recibida; se suma a `cantidadDisponible`, se registra en `MovimientoAccesorio` y se recalcula el `costoPromedio` ponderado del SKU:
     $$\text{costoPromedio}_{\text{nuevo}} = \frac{(\text{stockTotalAnterior} \times \text{costoPromedioActual}) + (\text{cantidadRecibida} \times \text{costoUnitario})}{ \text{stockTotalAnterior} + \text{cantidadRecibida}}$$

### 3.2 Traslados entre Bodegas (`OrdenTraslado`)
1. `ADMIN` o `OPERADOR` crea una `OrdenTraslado` (`PENDIENTE`) indicando `bodegaOrigenId`, `bodegaDestinoId` e ítems.
2. **Salida (`OPERADOR` de bodega origen):** Escanea los seriales salientes (pasan atómicamente de `DISPONIBLE` a `EN_TRANSITO`) o descuenta accesorios (`cantidadDisponible`). La orden pasa a `EN_TRANSITO`.
3. **Entrada (`OPERADOR` de bodega destino):** Escanea los seriales recibidos (pasan de `EN_TRANSITO` a `DISPONIBLE` en la nueva `bodegaId` y `ubicacionId`) o suma accesorios. La orden pasa a `RECIBIDA`.

### 3.3 Pedidos Manuales y Despacho (`PedidoVenta`)
1. **Creación Manual (`ADMIN` / `COMPRAS` / `GERENTE`):**
   - Se registra el pedido en `PENDIENTE_DESPACHO` para una `bodegaId`.
   - **Validación de saldo vendible:**
     - Para serializados: `Unidades DISPONIBLE en bodegaId - Unidades ya comprometidas en otros pedidos PENDIENTE_DESPACHO / EN_PREPARACION >= cantidad solicitada`.
     - Para accesorios: `cantidadDisponible >= cantidad solicitada`. Si pasa, se transfiere inmediatamente `cantidad` de `cantidadDisponible` a `cantidadReservada`.
2. **Picking & Packing (`OPERADOR` de `bodegaId`):**
   - Al abrir el pedido para preparar, pasa a `EN_PREPARACION` y registra `fechaInicioPreparacion`.
   - El operador escanea cada `numeroSerie` físico que introduce en la caja. El sistema valida que pertenezca al SKU del pedido, esté en `bodegaId` y tenga `estado = 'DISPONIBLE'`, cambiándolo atómicamente a `RESERVADO` (`pedidoVentaId`).
   - **Confirmación de Despacho:** Al completar todos los ítems e ingresar `transportista` y `guiaEnvio`, el pedido pasa a `DESPACHADO` (registrando `fechaDespacho` y `despachadoPorId`), los seriales pasan de `RESERVADO` a `DESPACHADO` con `fechaFinGarantiaCliente = fechaDespacho + mesesGarantiaCliente`, y en accesorios se descuenta `cantidadReservada`.

### 3.4 Postventa y Garantías (`CasoRMA`)
1. **Recepción y Validación (`POSTVENTA` / `ADMIN`):**
   - Se escanea `numeroSerie` o `imei1`/`imei2`. El sistema muestra fecha de despacho, cliente, proveedor original, `garantiaClienteVigente` (`fechaActual <= fechaFinGarantiaCliente`) y `garantiaProveedorVigente`.
   - Se abre `CasoRMA` (`RECIBIDO_CLIENTE` -> `EN_DIAGNOSTICO`) y la unidad pasa a `EN_RMA_CLIENTE`.
2. **Caso A — Garantía Expirada o Caso Rechazado por Mal Uso:**
   - El caso pasa a `RECHAZADO`. Cuando el cliente retira el equipo, se registra `fechaEntregaCliente` y la unidad vuelve a estado `DEVUELTO_CLIENTE`.
3. **Caso B — Garantía Válida y Retorno a Proveedor:**
   - Se despacha el equipo al proveedor original (`ENVIADO_PROVEEDOR`, unidad pasa a `EN_RMA_PROVEEDOR`, se registra `fechaEnvioProveedor` y `guiaRetornoProv`).
   - **Resolución 1 — Reemplazo (`RESUELTO_REEMPLAZO`):** Se registra el serial de reemplazo (ingresado desde proveedor o tomado de stock `DISPONIBLE`). La unidad defectuosa pasa automáticamente a `BAJA` (transición de sistema por RMA) y, al entregar el equipo nuevo al cliente (`fechaEntregaCliente`), el reemplazo pasa a `DESPACHADO` con garantía vigente igual al mayor valor entre el saldo restante de la garantía original o **90 días** desde la entrega.
   - **Resolución 2 — Nota de Crédito (`RESUELTO_NOTA_CREDITO`):** La unidad defectuosa pasa automáticamente a `BAJA` y se notifica a `COMPRAS`/`GERENTE`.

### 3.5 Retención y Anonimización de Datos (LOPDP)
- Los registros transaccionales no se eliminan físicamente. Para cumplir con el derecho de supresión de la LOPDP una vez vencidos los plazos legales de conservación tributaria (7 años según normativa SRI en Ecuador) y expiradas las garantías, un `ADMIN` puede ejecutar la anonimización de PII del pedido (`clienteNombre = "CLIENTE ANONIMIZADO"`, `clienteDocumento = "0000000000"`, `clienteTelefono = null`, `clienteDireccion = "ANONIMIZADO"`, `clienteAnonimizado = true`), dejando constancia en `LogAuditoriaSistema`.
