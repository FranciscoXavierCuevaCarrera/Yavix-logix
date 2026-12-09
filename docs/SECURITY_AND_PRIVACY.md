# Seguridad y Privacidad (SECURITY & PRIVACY) — Yavix-Logix

## 1. Matriz de Control de Acceso Basado en Roles (RBAC)

La autorización debe validarse siempre en el servidor (`Server Actions` y `Route Handlers`) mediante `src/lib/permissions.ts`. Ocultar elementos únicamente en la interfaz no se considera seguridad.

| Módulo / Acción | GERENTE | ADMIN | COMPRAS | OPERADOR | POSTVENTA |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Ver Catálogo y Stock (Cantidades) | Sí | Sí | Sí | Sí | Sí |
| Ver Costos de Compra y Valorización ($) | Sí | Sí | Sí | No | No |
| Crear / Editar Productos (SKU) | No | Sí | Sí | No | No |
| Gestionar Proveedores y Órdenes de Compra | No | Sí | Sí | No | No |
| Recepción Física y Escaneo Inbound | No | Sí | No | Sí | No |
| Traslados entre Bodegas | No | Sí | No | Sí | No |
| Crear Pedidos de Venta (Manual) | Sí | Sí | Sí | No | No |
| Picking, Packing y Despacho | No | Sí | No | Sí | No |
| Gestión de Garantías y RMA a Proveedor | No | Sí | No | No | Sí |
| Dar de `BAJA` una Unidad Física | Sí | Sí | No | No | No |
| Generar y Exportar Reportes Gerenciales | Sí | No | No | No | No |
| Gestión de Usuarios, Roles y Bodegas | No | Sí | No | No | No |

*Nota: El rol `ADMIN` puede consultar registros técnicos de auditoría del sistema, pero la generación y exportación de reportes gerenciales bajo demanda en `/reportes` es exclusiva del rol `GERENTE`.*

## 2. Integridad y Trazabilidad Inmutable
1. **Prohibición de Borrado Físico:** Ningún rol puede ejecutar `DELETE` en tablas transaccionales (`UnidadFisica`, `HistorialMovimiento`, `OrdenCompra`, `PedidoVenta`, `CasoRMA`). Las anulaciones se gestionan mediante cambio de estado (`CANCELADO` o `BAJA`) con motivo obligatorio.
2. **Registro Automático de Auditoría:** Toda mutación crítica guarda el `usuarioId` obtenido directamente de la sesión autenticada en el servidor, nunca desde un campo enviado por el cliente.
3. **Aislamiento de Costos (Data Sanitization):** Los DTOs devueltos al cliente para los roles `OPERADOR` y `POSTVENTA` deben excluir explícitamente los campos `costoPromedio`, `costoAdquisicion` y `costoUnitario`.

## 3. Privacidad de Datos Personales (PII)
En cumplimiento con la Ley Orgánica de Protección de Datos Personales (LOPDP):
- Los datos personales de clientes (`clienteNombre`, `clienteDocumento`, `clienteTelefono`, `clienteDireccion`) se recolectan únicamente para ejecutar el despacho y gestionar garantías.
- En las vistas del rol `OPERADOR`, solo se muestran el nombre y dirección estrictamente necesarios para rotular el paquete, sin exponer historial completo de compras del cliente.
- Toda exportación de reportes realizada desde `/api/reports/export` queda registrada con usuario, tipo de reporte, filtros aplicados y fecha/hora.

## 4. Seguridad Técnica de la Aplicación
- **Contraseñas:** Almacenadas únicamente mediante hash seguro (`bcrypt` con mínimo 12 rounds o `Argon2id`).
- **Sesiones:** Cookies `HttpOnly`, `Secure` y `SameSite=Lax`, con expiración automática tras 8 horas de inactividad.
- **Validación de Entradas:** Todo formulario y endpoint valida sus datos con esquemas estrictos de **Zod** antes de ejecutar consultas a PostgreSQL.
- **Secretos y Credenciales:** Las variables de entorno (`.env`, `DATABASE_URL`, `AUTH_SECRET`) nunca se suben al repositorio y deben estar listadas en `.gitignore`.
