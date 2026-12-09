# Especificación Funcional (SPEC) — Yavix-Logix

## 1. Visión General
**Yavix-Logix** es una plataforma web centralizada para administrar la logística de una tienda de equipos electrónicos. Controla el ciclo de vida completo de la mercancía: compra a proveedores, recepción en bodega con escaneo unitario, traslados entre almacenes, pedidos manuales de clientes, empaque/despacho, devoluciones por garantía hacia proveedores (RMA) y reportes gerenciales.

## 2. Catálogo e Inventario Híbrido

### 2.1 Clasificación de Productos (SKU)
Cada producto del catálogo maestro pertenece a una de dos modalidades definidas por el booleano `requiere_serie`:
- **Equipos Serializados (`requiere_serie = true`):** Celulares, laptops, tablets, consolas, monitores, componentes de alto valor. Cada unidad física tiene un `numero_serie` único global y opcionalmente un `imei` único.
- **Accesorios / Consumibles (`requiere_serie = false`):** Cables, cargadores, fundas, micas. Se controlan por cantidad entera (`StockAccesorio`) por almacén/ubicación.

### 2.2 Estados de una Unidad Física (`requiere_serie = true`)
1. `EN_TRANSITO`: Registrada en una Orden de Compra aprobada, pendiente de recepción física.
2. `DISPONIBLE`: Recibida, verificada y ubicada en estantería. Lista para venta o traslado.
3. `RESERVADO`: Asignada a un `PedidoVenta` en estado de preparación (Picking). No disponible para otras ventas.
4. `DESPACHADO`: Entregada al cliente final. Activa el cálculo de vigencia de garantía (`fecha_fin_garantia`).
5. `EN_RMA_CLIENTE`: Recibida por Postventa desde el cliente para evaluación de garantía.
6. `EN_RMA_PROVEEDOR`: Enviada de retorno al proveedor original para reemplazo o nota de crédito.
7. `BAJA`: Equipo declarado irreparable sin cobertura o extraviado (requiere aprobación de `ADMIN` o `GERENTE`).

### 2.3 Estructura Multi-Bodega
El sistema soporta múltiples almacenes o sucursales (`Bodega`). Cada bodega se subdivide en ubicaciones físicas (`Ubicacion`) con formato jerárquico: `BODEGA-PASILLO-ESTANTE-NIVEL` (ej. `UIO-01-A-03`).

## 3. Flujos Operativos Principales

### 3.1 Abastecimiento y Recepción (Inbound)
1. **Creación de Orden de Compra (`COMPRAS` / `ADMIN`):** Se selecciona el proveedor, bodega destino, SKUs, cantidades y `costo_unitario` pactado.
2. **Recepción Física (`OPERADOR`):**
   - El operador abre la Orden de Compra en estado `PENDIENTE` o `PARCIAL`.
   - Para productos serializados: escanea el código de barras del `numero_serie` (y `imei` si aplica). El sistema valida unicidad global y crea la `UnidadFisica` en estado `DISPONIBLE`.
   - Para accesorios: ingresa la cantidad recibida y se suma al stock de la bodega/ubicación.
   - Si la cantidad recibida es menor a la ordenada, la orden queda en estado `PARCIAL` hasta completar entrega o cerrarla manualmente.

### 3.2 Traslados entre Bodegas
1. Un `ADMIN` o `OPERADOR` crea una `OrdenTraslado` indicando bodega origen, bodega destino y los items.
2. Si son equipos serializados, se escanean los seriales salientes (pasan temporalmente a `EN_TRANSITO`).
3. Al llegar a la bodega destino, el operador receptor escanea los mismos seriales para confirmar recepción y asignarles su nueva ubicación (`DISPONIBLE`).

### 3.3 Pedidos de Venta y Despacho (Outbound)
1. **Creación Manual de Pedido (`ADMIN` / `COMPRAS` / `GERENTE`):**
   - Cuando un cliente realiza una compra, se registra un `PedidoVenta` con datos del cliente, bodega de despacho, SKUs solicitados y precios de venta.
   - El sistema verifica disponibilidad de stock en la bodega seleccionada antes de confirmar el pedido.
2. **Picking & Packing (`OPERADOR`):**
   - El operador selecciona un pedido en cola (`PENDIENTE_DESPACHO`).
   - El sistema bloquea/reserva la cantidad requerida.
   - En la pantalla de empaque, el operador **debe escanear el `numero_serie` físico** de cada equipo que mete en la caja.
   - **Validación estricta:** Si el serial escaneado no pertenece al SKU del pedido, pertenece a otra bodega o no está `DISPONIBLE`, el sistema bloquea la acción con alerta sonora/visual de error.
   - Al completar el escaneo de todos los ítems, el operador registra la guía de envío / transportista y cierra el despacho: los equipos pasan a `DESPACHADO` y se fija `fecha_fin_garantia = fecha_despacho + meses_garantia`.

### 3.4 Postventa y Garantías con Retorno a Proveedor (RMA)
1. **Recepción de Equipo (`POSTVENTA`):**
   - El técnico escanea el `numero_serie` o `imei` presentado por el cliente.
   - El sistema despliega: datos de compra, fecha de despacho, proveedor original de ese serial y estado de garantía (`VIGENTE` o `EXPIRADA`).
   - Se abre un `CasoRMA` documentando la falla reportada y evidencia visual/notas. El equipo pasa a `EN_RMA_CLIENTE`.
2. **Resolución y Retorno a Proveedor:**
   - Si la garantía es válida, Soporte Postventa genera un **Envío RMA a Proveedor**, cambiando el estado del serial a `EN_RMA_PROVEEDOR` y vinculándolo al proveedor que lo vendió originalmente.
   - **Cierre del Caso:** Cuando el proveedor responde, Postventa registra una de dos resoluciones:
     - *Reemplazo físico:* Se ingresa el nuevo `numero_serie` entregado por el proveedor (hereda la garantía restante o inicia nueva según política) y el serial defectuoso pasa a `BAJA` (devuelto a proveedor).
     - *Nota de crédito / Reembolso:* El serial defectuoso queda cerrado como `BAJA` y se notifica a `COMPRAS` / `GERENTE`.

### 3.5 Reportes Gerenciales Bajo Demanda
El rol `GERENTE` dispone de un módulo dedicado para consultar y exportar en **Excel (.xlsx)** y **PDF** los siguientes reportes (detallados en `docs/REPORTS.md`):
1. Inventario Valorizado y Alertas de Stock Crítico.
2. Antigüedad de Inventario (Aging) por Serial.
3. Despachos y Eficiencia Operativa (SLA).
4. Garantías y Tasa de Falla por Proveedor/Modelo (RMA).
5. Auditoría Completa de Movimientos.
