# Especificación de Reportes Gerenciales (REPORTS) — Yavix-Logix

## 1. Reglas Generales del Módulo
- **Acceso Exclusivo:** Solo el rol `GERENTE` puede acceder a `/reportes` y ejecutar descargas de reportes financieros y operativos bajo demanda.
- **Generación Bajo Demanda:** Todos los reportes se calculan en tiempo real al momento en que el Gerente los solicita.
- **Formatos de Exportación:**
  - **Excel (.xlsx):** Generado con `exceljs`. Incluye hoja de resumen ejecutivo, hoja de datos detallados con filtros automáticos, formato de moneda (`$#,##0.00`) y fila de totales con fórmulas nativas.
  - **PDF (.pdf):** Generado con `@react-pdf/renderer`. Incluye encabezado corporativo de Yavix-Logix, fecha y hora de generación, usuario solicitante, filtros aplicados, tabla paginada y pie de página.

## 2. Catálogo de Reportes Bajo Demanda

### Reporte 1: Inventario Valorizado y Stock Crítico
- **Objetivo:** Conocer el capital exacto inmovilizado en bodega y detectar qué SKUs requieren reabastecimiento urgente.
- **Filtros:** Bodega/Sucursal, Categoría, Marca, Solo stock crítico (checkbox).
- **Columnas:** `SKU`, `Producto`, `Marca`, `Bodega`, `Tipo (Serial/Accesorio)`, `Stock Disponible`, `Stock Reservado`, `Stock Mínimo`, `Estado Stock (OK / CRÍTICO)`, `Costo Promedio Unitario ($)`, `Valor Total Inventario ($)`.
- **Fórmula:** `Valor Total = (Stock Disponible + Stock Reservado) * Costo Promedio Unitario`.

### Reporte 2: Antigüedad de Inventario (Aging por Serial)
- **Objetivo:** Identificar equipos electrónicos que llevan demasiado tiempo sin rotación para aplicar promociones o liquidaciones antes de que se devalúen.
- **Filtros:** Bodega, Marca, Rango de días en bodega (`0-30 días`, `31-60 días`, `61-90 días`, `+90 días`).
- **Columnas:** `SKU`, `Producto`, `Número de Serie`, `IMEI`, `Bodega`, `Ubicación`, `Proveedor`, `Fecha Ingreso`, `Días en Bodega`, `Costo Adquisición ($)`.

### Reporte 3: Despachos y Eficiencia Operativa (SLA)
- **Objetivo:** Medir el volumen de salidas y la rapidez con la que bodega prepara y despacha los pedidos de clientes.
- **Filtros:** Rango de fechas (`fechaDespacho`), Bodega, Operador responsable.
- **Columnas:** `Código Pedido`, `Fecha Creación`, `Fecha Despacho`, `Tiempo Preparación (Horas)`, `Cliente`, `Bodega`, `Cantidad Equipos`, `Transportista`, `Guía de Envío`.

### Reporte 4: Garantías y Tasa de Falla por Proveedor y Modelo (RMA)
- **Objetivo:** Evaluar qué marcas o proveedores presentan mayor tasa de defectos y controlar el dinero retenido en garantías enviadas a proveedor.
- **Filtros:** Rango de fechas, Proveedor, Marca, Estado RMA (`RECIBIDO_CLIENTE`, `EN_DIAGNOSTICO`, `ENVIADO_PROVEEDOR`, `RESUELTO_REEMPLAZO`, `RESUELTO_NOTA_CREDITO`, `RECHAZADO`).
- **Columnas:** `Código RMA`, `Fecha Reclamo`, `SKU`, `Producto`, `Número de Serie`, `Proveedor`, `Falla Reportada`, `Estado RMA`, `Guía Retorno Proveedor`, `Costo Equipo ($)`, `Días en Proceso RMA`.
- **KPI de Cabecera:** Porcentaje de falla = `(Total RMA del modelo / Total Unidades Vendidas del modelo) * 100`.

### Reporte 5: Auditoría de Movimientos y Trazabilidad
- **Objetivo:** Rastrear cada movimiento físico o ajuste para investigaciones internas y control de mermas.
- **Filtros:** Rango de fechas, Usuario, Tipo de Acción (`RECEPCION_OC`, `DESPACHO_PEDIDO`, `TRASLADO`, `INGRESO_RMA`, `RETORNO_PROVEEDOR`, `BAJA`), Número de Serie.
- **Columnas:** `Fecha y Hora`, `Usuario`, `Rol`, `Acción`, `Número de Serie`, `SKU`, `Estado Anterior`, `Estado Nuevo`, `Documento Referencia`, `Notas`.
