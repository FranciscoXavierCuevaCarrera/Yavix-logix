# Guía de Estilo y UX Operativa (STYLE) — Yavix-Logix

## 1. Identidad Visual y Tipografía
- **Estética:** Interfaz operativa de alta densidad y alto contraste, pensada para uso prolongado en bodega y oficina.
- **Fuente UI:** `Inter` (sans-serif) para etiquetas, navegación y formularios.
- **Fuente Técnica (Obligatoria):** `JetBrains Mono` (`font-mono tabular-nums`) para **todos** los identificadores: `sku`, `numeroSerie`, `imei1`, `imei2`, códigos de bodega (`BOD-UIO-01`), ubicaciones (`A-01-N2`), códigos de órdenes (`OC-2026-0001`, `TR-2026-0001`, `PED-2026-0001`, `RMA-2026-0001`) y cifras monetarias.

## 2. Formatos Estandarizados de Códigos
- **Bodega:** `BOD-{CIUDAD}-{NN}` (ej. `BOD-UIO-01`, `BOD-GYE-01`).
- **Ubicación física:** `{PASILLO}-{ESTANTE}-{NIVEL}` (ej. `A-01-N2`).
- **Documentos:** `OC-YYYY-NNNN`, `TR-YYYY-NNNN`, `PED-YYYY-NNNN`, `RMA-YYYY-NNNN`.

## 3. Sistema de Badges por Entidad

### 3.1 `EstadoUnidad`
| Estado | Color Tailwind | Uso |
|---|---|---|
| `DISPONIBLE` | `bg-emerald-100 text-emerald-800 border-emerald-300` | Listo en estantería |
| `RESERVADO` | `bg-amber-100 text-amber-800 border-amber-300` | Escaneado en caja (Picking) |
| `EN_TRANSITO` | `bg-blue-100 text-blue-800 border-blue-300` | En traslado entre bodegas |
| `DESPACHADO` | `bg-slate-100 text-slate-700 border-slate-300` | Entregado a cliente |
| `EN_RMA_CLIENTE` | `bg-orange-100 text-orange-800 border-orange-300` | Recibido en Postventa |
| `EN_RMA_PROVEEDOR` | `bg-purple-100 text-purple-800 border-purple-300` | Enviado a proveedor |
| `DEVUELTO_CLIENTE` | `bg-cyan-100 text-cyan-800 border-cyan-300` | Devuelto tras rechazo/revisión |
| `BAJA` | `bg-rose-100 text-rose-800 border-rose-300` | Retirado definitivamente |

### 3.2 `EstadoOrdenCompra`
| Estado | Color Tailwind |
|---|---|
| `BORRADOR` | `bg-slate-100 text-slate-700 border-slate-300` |
| `APROBADA` | `bg-blue-100 text-blue-800 border-blue-300` |
| `PARCIAL` | `bg-amber-100 text-amber-800 border-amber-300` |
| `COMPLETADA` | `bg-emerald-100 text-emerald-800 border-emerald-300` |
| `CERRADA_PARCIAL` | `bg-indigo-100 text-indigo-800 border-indigo-300` |
| `CANCELADA` | `bg-rose-100 text-rose-800 border-rose-300` |

### 3.3 `EstadoTraslado`
| Estado | Color Tailwind |
|---|---|
| `PENDIENTE` | `bg-slate-100 text-slate-700 border-slate-300` |
| `EN_TRANSITO` | `bg-blue-100 text-blue-800 border-blue-300` |
| `RECIBIDA` | `bg-emerald-100 text-emerald-800 border-emerald-300` |
| `CANCELADA` | `bg-rose-100 text-rose-800 border-rose-300` |

### 3.4 `EstadoPedido`
| Estado | Color Tailwind |
|---|---|
| `PENDIENTE_DESPACHO` | `bg-amber-100 text-amber-800 border-amber-300` |
| `EN_PREPARACION` | `bg-blue-100 text-blue-800 border-blue-300` |
| `DESPACHADO` | `bg-emerald-100 text-emerald-800 border-emerald-300` |
| `CANCELADO` | `bg-rose-100 text-rose-800 border-rose-300` |

### 3.5 `EstadoRMA`
| Estado | Color Tailwind |
|---|---|
| `RECIBIDO_CLIENTE` | `bg-orange-100 text-orange-800 border-orange-300` |
| `EN_DIAGNOSTICO` | `bg-amber-100 text-amber-800 border-amber-300` |
| `ENVIADO_PROVEEDOR` | `bg-purple-100 text-purple-800 border-purple-300` |
| `RESUELTO_REEMPLAZO` | `bg-emerald-100 text-emerald-800 border-emerald-300` |
| `RESUELTO_NOTA_CREDITO` | `bg-teal-100 text-teal-800 border-teal-300` |
| `RECHAZADO` | `bg-rose-100 text-rose-800 border-rose-300` |

## 4. Experiencia de Escaneo (Zero-Mouse & Política de Audio)
- **Desbloqueo de Web Audio API:** Al abrir `/recepcion`, `/traslados` o `/despachos`, mostrar un banner/botón destacado **"Iniciar turno (Activar alertas de audio)"** que inicializa `AudioContext` tras el clic del operador y enfoca automáticamente el campo de escaneo.
- **Feedback Inmediato:**
  - Escaneo válido: destello verde (`bg-emerald-50`) + bip agudo corto (880 Hz, 100 ms) + limpieza y re-enfoque automático del input.
  - Error (serial duplicado, estado inválido, conflicto de concurrencia o SKU incorrecto): destello rojo (`bg-rose-50`) + doble bip grave (220 Hz) + alerta persistente en pantalla.
