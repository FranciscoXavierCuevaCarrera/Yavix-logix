# Seguridad, Control de Acceso y Privacidad LOPDP — Yavix-Logix

## 1. Matriz de Permisos (RBAC)

| Módulo / Acción | GERENTE | ADMIN | COMPRAS | OPERADOR | POSTVENTA |
|---|:---:|:---:|:---:|:---:|:---:|
| Ver Dashboard con KPIs Financieros y Costos | ✅ | ❌ | ✅ (Compras) | ❌ | ❌ |
| Ver Catálogo de Productos y Proveedores | ✅ | ✅ | ✅ | ✅ (Sin costos) | ✅ (Sin costos) |
| Crear / Editar SKUs, Proveedores y Precios | ❌ | ✅ | ✅ | ❌ | ❌ |
| Ver Órdenes de Compra (`/compras`) | ✅ (Solo lectura) | ✅ | ✅ | ❌ | ❌ |
| Crear, Aprobar y Cerrar Órdenes de Compra | ❌ | ✅ | ✅ | ❌ | ❌ |
| Recepción Física de Mercadería (`/recepcion`) | ❌ | ✅ | ❌ | ✅ (Su bodega) | ❌ |
| Traslados entre Bodegas (`/traslados`) | ✅ (Solo lectura) | ✅ | ❌ | ✅ (Su bodega) | ❌ |
| Crear y Cancelar Pedidos Manuales (`/pedidos`) | ✅ | ✅ | ✅ | ❌ | ❌ |
| Picking, Packing y Despacho (`/despachos`) | ❌ | ✅ | ❌ | ✅ (Su bodega) | ❌ |
| Gestión de Garantías y RMA (`/postventa`) | ✅ (Solo lectura) | ✅ | ❌ | ❌ | ✅ |
| Cierre de RMA (Baja automática de unidad por sistema) | ❌ | ✅ | ❌ | ❌ | ✅ |
| Baja Manual de Inventario (daño/pérdida) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Centro de Reportes y Exportación (`/reportes`) | ✅ | ❌ | ❌ | ❌ | ❌ |
| Administración de Usuarios, Roles y Bodegas (`/admin`) | ❌ | ✅ | ❌ | ❌ | ❌ |
| Ver Auditoría del Sistema (`LogAuditoriaSistema`) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Ejecutar Anonimización de PII (LOPDP) | ❌ | ✅ | ❌ | ❌ | ❌ |

> **Nota sobre bajas de inventario:** Existen dos flujos diferenciados. La **baja manual** (`BAJA_MANUAL`, ej. equipo dañado en bodega o extraviado) requiere rol `GERENTE` o `ADMIN` y se registra en `LogAuditoriaSistema`. La **baja automática por RMA** (`BAJA_RMA`) es una transición controlada por el sistema dentro de la transacción de cierre de un `CasoRMA` (`RESUELTO_REEMPLAZO` o `RESUELTO_NOTA_CREDITO`), ejecutada por `POSTVENTA` o `ADMIN`.

## 2. Reglas de Autenticación y Sesiones
- Contraseñas hasheadas con **bcrypt** (costo mínimo 12).
- **Revalidación obligatoria en BD:** Cada Server Action y Route Handler verifica en PostgreSQL que `usuario.activo === true`, lee su `rol` actualizado y comprueba que `(NOW() - lastActivityAt) <= 8 horas`. Si un `ADMIN` desactiva a un usuario o le cambia el rol, el efecto es inmediato en la siguiente petición.
- **Alcance por bodega:** Todo `OPERADOR` tiene asignado un `bodegaId` obligatorio. El backend inyecta `where: { bodegaId: sessionUser.bodegaId }` en todas sus operaciones de recepción, traslados y despachos, impidiendo manipular stock de otras bodegas incluso alterando el payload HTTP.
- **Seed seguro:** `prisma/seed.ts` verifica `if (process.env.NODE_ENV === "production") throw new Error(...)` para impedir credenciales de prueba en entornos productivos.

## 3. Auditoría Inmutable
1. **`HistorialMovimiento`:** Registra toda transición de estado de `UnidadFisica`.
2. **`MovimientoAccesorio`:** Registra todo incremento, reserva, descuento o traslado en `StockAccesorio`.
3. **`LogAuditoriaSistema`:** Registra eventos administrativos y sensibles:
   - Exportación de reportes (qué reporte, formato, filtros, usuario, timestamp).
   - Creación/desactivación de usuarios y cambios de rol o bodega.
   - Modificaciones de `costoPromedio` o `precioVenta`.
   - Bajas manuales de inventario.
   - Procesos de anonimización LOPDP.

## 4. Protección de Datos Personales (LOPDP — Ecuador)
- **Minimización de Datos por Rol:**
  - `OPERADOR` en `/despachos` ve únicamente `clienteNombre`, `clienteDireccion` y `clienteTelefono` necesarios para generar la guía de envío; **no** tiene acceso a `clienteDocumento` (cédula/RUC), precios unitarios ni costos.
  - `POSTVENTA` visualiza los datos del cliente estrictamente asociados al serial consultado para validar titularidad de garantía.
- **Conservación Legal y Derecho de Supresión (Anonimización):**
  - Por obligación tributaria y trazabilidad de activos, los registros de `PedidoVenta` no se eliminan físicamente.
  - Una vez vencido el plazo legal de conservación tributaria (referencia general: **7 años** para documentación contable/tributaria ante el SRI) y expirada la vigencia de la garantía del equipo, un `ADMIN` puede ejecutar la acción de anonimización de PII sobre el pedido (`clienteAnonimizado = true`), reemplazando nombre, documento, teléfono y dirección por valores anonimizados y dejando registro en `LogAuditoriaSistema`.
  - *Nota legal:* Validar los plazos exactos de retención, consentimiento informado y procedimiento de atención de derechos ARCO/LOPDP con asesoría legal antes del despliegue en producción.
