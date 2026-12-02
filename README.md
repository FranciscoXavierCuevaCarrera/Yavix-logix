# Yavix-Logix 📦⚡

Sistema integral de gestión logística, control de inventario híbrido, trazabilidad unitaria (Serial/IMEI), despachos y garantías (RMA a proveedor) diseñado específicamente para tiendas y distribuidoras de equipos electrónicos.

## 🎯 Características Principales
- **Inventario Híbrido y Multi-Bodega:** Control exacto unidad por unidad mediante Número de Serie / IMEI para equipos electrónicos y control por cantidad para accesorios.
- **Trazabilidad Inmutable:** Historial completo de cada equipo desde la orden de compra hasta su entrega al cliente o retorno al proveedor.
- **Operación de Alta Velocidad (Zero-Mouse):** Pantallas optimizadas para lectores de código de barras USB/Bluetooth con feedback visual y sonoro inmediato.
- **Gestión de Pedidos y Despachos:** Creación manual de pedidos de venta, reserva automática de stock y verificación obligatoria de seriales en empaque (Picking/Packing).
- **Postventa y RMA a Proveedor:** Validación instantánea de garantía vigente y flujo de retorno hacia el proveedor original.
- **Reportes Gerenciales Bajo Demanda:** Generación y exportación en tiempo real a **Excel (.xlsx)** y **PDF** para toma de decisiones ejecutivas.

## 👥 Roles del Sistema (RBAC)
1. **Gerente:** Reportes bajo demanda, valorización financiera, costos y KPIs.
2. **Administrador:** Configuración global, usuarios, catálogo maestro, bodegas y auditoría.
3. **Compras:** Proveedores, órdenes de compra y costos de adquisición.
4. **Operador de Bodega:** Recepción, escaneo, ubicación, picking/packing y traslados.
5. **Soporte Postventa:** Recepción de devoluciones, validación de garantías y RMA a proveedor.

## 🛠️ Stack Tecnológico
- **Framework:** Next.js 15 (App Router) + TypeScript
- **UI & Estilos:** Tailwind CSS + Shadcn/UI
- **Base de Datos:** PostgreSQL + Prisma ORM
- **Autenticación:** Auth.js (NextAuth v5)
- **Exportación:** ExcelJS + `@react-pdf/renderer`

## 📚 Documentación del Proyecto
Toda la arquitectura y reglas de negocio están definidas en `/docs`:
- [`docs/SPEC.md`](docs/SPEC.md) — Especificación funcional y reglas de negocio.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arquitectura técnica y estructura del código.
- [`docs/DATABASE.md`](docs/DATABASE.md) — Modelo entidad-relación y esquema Prisma.
- [`docs/REPORTS.md`](docs/REPORTS.md) — Definición de reportes gerenciales bajo demanda.
- [`docs/SECURITY_AND_PRIVACY.md`](docs/SECURITY_AND_PRIVACY.md) — Matriz de permisos, auditoría y protección de datos.
- [`docs/STYLE.md`](docs/STYLE.md) — Guía de diseño UI/UX y estándares de componentes.
- [`docs/PROMPTS.md`](docs/PROMPTS.md) — Prompts maestros para desarrollo asistido con Antigravity.
- [`docs/PLAN.md`](docs/PLAN.md) — Plan de implementación por fases.
