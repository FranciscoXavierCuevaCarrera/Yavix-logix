# Arquitectura Técnica (ARCHITECTURE) — Yavix-Logix

## 1. Stack Tecnológico
- **Lenguaje:** TypeScript 5.x (Strict Mode)
- **Framework Full-Stack:** Next.js 15 (App Router, Server Components, Server Actions)
- **Estilos & UI:** Tailwind CSS v4 + Shadcn/UI + Lucide Icons
- **Base de Datos:** PostgreSQL 16
- **ORM:** Prisma ORM v6
- **Autenticación y Sesiones:** Auth.js (NextAuth v5) con estrategia JWT enriquecida con `role` y `bodegaId`.
- **Validación:** Zod (esquemas compartidos entre cliente y servidor).
- **Generación de Documentos:**
  - `exceljs` para reportes `.xlsx` con hojas múltiples, encabezados estilizados y fórmulas.
  - `@react-pdf/renderer` para reportes ejecutivos `.pdf` y etiquetas/guías de despacho.
- **Soporte de Hardware:** Lectores de código de barras HID (USB/Bluetooth configurados con sufijo `Enter`) + fallback mediante cámara web (`html5-qrcode`).

## 2. Arquitectura de Carpetas

```text
yavix-logix/
├── docs/                          # Documentación funcional y técnica
├── prisma/
│   ├── schema.prisma              # Esquema relacional
│   └── seed.ts                    # Datos iniciales (usuarios, bodegas, SKUs de prueba)
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/             # Inicio de sesión
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx         # Sidebar dinámico según rol del usuario
│   │   │   ├── page.tsx           # Dashboard principal (KPIs adaptados al rol)
│   │   │   ├── catalogo/          # Gestión de SKUs y Proveedores
│   │   │   ├── inventario/        # Consulta de stock, ubicaciones y búsqueda global por Serial/IMEI
│   │   │   ├── compras/           # Órdenes de compra (Rol: COMPRAS, ADMIN, GERENTE)
│   │   │   ├── recepcion/         # Escaneo de ingreso de mercancía (Rol: OPERADOR)
│   │   │   ├── traslados/         # Movimientos entre bodegas
│   │   │   ├── pedidos/           # Creación manual de pedidos de clientes
│   │   │   ├── despachos/         # Cola de Picking & Packing con validación por escaneo
│   │   │   ├── rma/               # Postventa y gestión de retornos a proveedor
│   │   │   ├── reportes/          # Centro de reportes bajo demanda (Exclusivo GERENTE)
│   │   │   └── admin/             # Usuarios, roles, bodegas y logs de auditoría
│   │   └── api/
│   │       ├── auth/[...nextauth]/
│   │       └── reports/export/    # Endpoint seguro para descarga de archivos .xlsx y .pdf
│   ├── components/
│   │   ├── ui/                    # Componentes base Shadcn
│   │   ├── shared/                # DataTables, Badges de estado, Filtros
│   │   └── scanner/               # Input inteligente con auto-focus y captura de ráfagas de escáner
│   ├── lib/
│   │   ├── auth.ts                # Configuración Auth.js y helpers de sesión
│   │   ├── db.ts                  # Singleton de PrismaClient
│   │   ├── permissions.ts         # Matriz RBAC y guards de autorización
│   │   ├── validators/            # Esquemas Zod por módulo
│   │   └── services/              # Lógica de negocio aislada (transactions)
│   │       ├── inventory.service.ts
│   │       ├── orders.service.ts
│   │       ├── rma.service.ts
│   │       └── reports.service.ts
│   └── types/                     # Definiciones de tipos TypeScript y DTOs limpios sin costos
└── AGENTS.md
