# Guía de Estilo y UX Operativa (STYLE) — Yavix-Logix

## 1. Filosofía de Diseño: "Industrial Tech Clean"
**Yavix-Logix** es una plataforma de operación diaria utilizada en oficinas administrativas y bodegas con iluminación variable. La interfaz prioriza legibilidad inmediata, alto contraste y mínima fricción operativa.

## 2. Tipografía y Jerarquía Visual
- **Fuente Principal (UI):** `Inter` o `Geist Sans`, limpia y legible en tablas densas.
- **Fuente Monoespaciada (Obligatoria para Códigos):** `JetBrains Mono` o `Geist Mono` (`font-mono`).
  - **Regla estricta:** Todo `SKU`, `Número de Serie`, `IMEI`, `Código de Ubicación`, `Código de OC/Pedido/RMA` y `Guía de Envío` debe renderizarse usando `font-mono` y `tabular-nums` para evitar confusiones visuales entre `0` (cero) y `O`, o `1` e `I`.

## 3. Paleta de Colores Semántica (Tailwind CSS)
- **Fondo Base:** Gris neutro claro (`slate-50` / `#F8FAFC`) con tarjetas blancas (`#FFFFFF`) y bordes sutiles (`slate-200`).
- **Color Primario de Marca:** Azul Índigo (`indigo-600` / `#4F46E5`) para botones principales y elemento activo en el menú lateral.
- **Badges de Estado Estandarizados:**
  - `DISPONIBLE`: Verde Esmeralda (`bg-emerald-100 text-emerald-800 border-emerald-200`)
  - `RESERVADO`: Ámbar (`bg-amber-100 text-amber-800 border-amber-200`)
  - `EN_TRANSITO`: Azul Cielo (`bg-sky-100 text-sky-800 border-sky-200`)
  - `DESPACHADO`: Gris Pizarra (`bg-slate-100 text-slate-700 border-slate-200`)
  - `EN_RMA_CLIENTE`: Naranja (`bg-orange-100 text-orange-800 border-orange-200`)
  - `EN_RMA_PROVEEDOR`: Púrpura (`bg-purple-100 text-purple-800 border-purple-200`)
  - `BAJA` / `STOCK_CRITICO`: Rojo Carmesí (`bg-red-100 text-red-800 border-red-200`)

## 4. UX "Zero-Mouse" para Pantallas de Bodega (`/recepcion`, `/despachos`, `/traslados`)
1. **Input de Escaneo Protagonista:** El componente `<BarcodeScannerInput />` debe tener altura mínima de `48px` (`h-12`), texto grande (`text-lg font-mono`), borde resaltado cuando está activo (`ring-2 ring-indigo-600`) y recuperar automáticamente el foco tras cada lectura.
2. **Feedback Multisensorial Inmediato:**
   - **Escaneo Exitoso:** Destello verde sutil en el contenedor, pitido agudo corto (`880Hz` con Web Audio API) e inserción inmediata al inicio de la lista sin recargar la página.
   - **Error de Escaneo (serial duplicado, SKU incorrecto, equipo no disponible):** Alerta roja de alto contraste con mensaje claro en español, pitido grave (`220Hz`) y limpieza automática del input para el siguiente intento.
3. **Botones Táctiles Amplios:** Los botones de confirmación en pantallas de bodega deben tener al menos `44px` de altura para facilitar el uso en tablets o monitores táctiles.

## 5. Diseño de Tablas y Centro de Reportes
- **Tablas Operativas:** Buscador instantáneo por serial o SKU en la cabecera, paginación clara y alineación a la derecha para todas las columnas numéricas y monetarias.
- **Pantalla `/reportes` (Gerente):** Tarjetas superiores para elegir uno de los 5 reportes, barra horizontal de filtros, tabla de vista previa en pantalla y botones diferenciados para **Exportar Excel (.xlsx)** y **Exportar PDF**.
