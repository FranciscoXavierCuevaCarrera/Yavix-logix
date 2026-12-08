# Yavix-Logix — Sistema de Logística, Trazabilidad Serializada y Garantías

Plataforma web para la gestión integral de inventario híbrido (equipos electrónicos con Número de Serie/IMEI y accesorios por cantidad), compras a proveedores, recepción por escáner, traslados entre bodegas, pedidos manuales, despacho (Picking & Packing), postventa con RMA a proveedor y reportes gerenciales bajo demanda.

## Stack Tecnológico (Versiones Fijadas)
- **Framework:** Next.js 16 (App Router, Server Actions, Route Handlers) + TypeScript 5 (`strict: true`)
- **Base de Datos y ORM:** PostgreSQL 16 + Prisma ORM 7
- **Autenticación:** Auth.js v5 con validación de estado/rol en servidor y control de inactividad
- **UI y Escaneo:** Tailwind CSS v4 + Shadcn/UI + `@yudiel/react-qr-scanner` (fallback cámara) + lectores HID USB/Bluetooth
- **Exportación de Reportes:** `exceljs` (`.xlsx`) y `@react-pdf/renderer` (`.pdf`)

## Roles del Sistema
1. **GERENTE:** Visión global, costos, aprobación de bajas manuales y acceso exclusivo al centro de reportes (`/reportes`).
2. **ADMIN:** Administración de usuarios, roles, bodegas, auditoría del sistema y respaldo operativo.
3. **COMPRAS:** Catálogo maestro (SKUs), proveedores, costos y gestión de Órdenes de Compra.
4. **OPERADOR:** Recepción física, traslados, picking, packing y despachos dentro de su bodega asignada (sin visibilidad de costos).
5. **POSTVENTA:** Recepción de equipos por garantía, diagnóstico, RMA a proveedor y entrega de reemplazos/devoluciones (sin visibilidad de costos).

## Primeros Pasos (Entorno Local)

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno:**
   Copia el archivo de ejemplo y completa las credenciales locales:
   ```bash
   cp .env.example .env
   ```
   Variables requeridas en `.env`:
   ```env
   DATABASE_URL="postgresql://usuario:password@localhost:5432/yavix_logix?schema=public"
   AUTH_SECRET="genera-un-secreto-aleatorio-de-32-caracteres"
   NODE_ENV="development"
   ```

3. **Ejecutar migraciones y cargar datos de prueba:**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```
   *Nota de seguridad: El script `prisma/seed.ts` verifica `NODE_ENV !== 'production'` y aborta automáticamente si se intenta ejecutar en producción.*

4. **Iniciar servidor de desarrollo:**
   ```bash
   npm run dev
   ```

## Documentación del Proyecto
- [`AGENTS.md`](./AGENTS.md) — Reglas obligatorias de arquitectura, concurrencia y seguridad para agentes de IA.
- [`docs/SPEC.md`](./docs/SPEC.md) — Especificación funcional, reglas de negocio y flujos operativos.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Arquitectura técnica, estructura de carpetas y patrones.
- [`docs/DATABASE.md`](./docs/DATABASE.md) — Modelo relacional y esquema `prisma/schema.prisma`.
- [`docs/REPORTS.md`](./docs/REPORTS.md) — Especificación de los 5 reportes gerenciales bajo demanda.
- [`docs/SECURITY_AND_PRIVACY.md`](./docs/SECURITY_AND_PRIVACY.md) — Matriz RBAC, auditoría y cumplimiento LOPDP.
- [`docs/STYLE.md`](./docs/STYLE.md) — Sistema de diseño, tipografía monoespaciada, badges y UX Zero-Mouse.
- [`docs/PROMPTS.md`](./docs/PROMPTS.md) — Prompts atómicos por sub-fase para Antigravity.
- [`docs/PLAN.md`](./docs/PLAN.md) — Plan de implementación con checklist por fases.
