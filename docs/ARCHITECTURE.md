# Arquitectura Técnica (ARCHITECTURE) — Yavix-Logix

## 1. Stack Tecnológico (Versiones Fijadas)
- **Framework:** Next.js 16 (App Router, Server Components, Server Actions, Route Handlers)
- **Lenguaje:** TypeScript 5 (`strict: true`, prohibido `any`)
- **Base de Datos y ORM:** PostgreSQL 16 + Prisma ORM 7
- **Autenticación y Sesión:** Auth.js v5 (Credentials Provider) + revalidación obligatoria de `activo`, `rol` y `lastActivityAt` contra PostgreSQL en los guards del servidor
- **Estilos y UI:** Tailwind CSS v4 + Shadcn/UI + Lucide Icons
- **Escaneo de Códigos:** Lectores HID (USB/Bluetooth en modo teclado) + `@yudiel/react-qr-scanner` como fallback de cámara móvil/tablet
- **Validación:** Zod (contratos compartidos cliente/servidor)
- **Reportes:** `exceljs` (`.xlsx`) y `@react-pdf/renderer` (`.pdf`)

## 2. Estructura de Carpetas

```text
yavix-logix/
├── AGENTS.md                         # Reglas obligatorias para agentes IA (en raíz)
├── README.md
├── .env.example
├── prisma/
│   ├── schema.prisma                 # Fuente única de verdad del modelo de datos
│   └── seed.ts                       # Datos iniciales (bloqueado en NODE_ENV=production)
├── docs/
│   ├── SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── REPORTS.md
│   ├── SECURITY_AND_PRIVACY.md
│   ├── STYLE.md
│   ├── PROMPTS.md
│   └── PLAN.md
└── src/
    ├── app/
    │   ├── (auth)/
    │   │   └── login/page.tsx
    │   ├── (dashboard)/
    │   │   ├── layout.tsx            # Sidebar dinámico según rol y bodega
    │   │   ├── page.tsx              # Dashboard operativo/gerencial
    │   │   ├── inventario/           # Consulta stock, búsqueda serial/IMEI, bajas manuales
    │   │   ├── compras/              # Catálogo SKU, proveedores, OC (GERENTE solo lectura)
    │   │   ├── recepcion/            # Escaneo físico de OC (HID / cámara)
    │   │   ├── traslados/            # Salida y entrada entre bodegas
    │   │   ├── pedidos/              # Pedidos manuales de clientes
    │   │   ├── despachos/            # Picking & Packing con escaneo obligatorio
    │   │   ├── postventa/            # Garantías y gestión de RMA
    │   │   ├── reportes/             # Centro de reportes (exclusivo GERENTE)
    │   │   └── admin/                # Usuarios, roles, bodegas, auditoría y LOPDP
    │   └── api/
    │       ├── auth/[...nextauth]/route.ts
    │       └── reportes/[tipo]/route.ts  # Streaming seguro de .xlsx / .pdf
    ├── components/
    │   ├── ui/                       # Primitivos Shadcn/UI
    │   ├── scanner/                  # ScannerInput HID, CameraScanner y AudioUnlockButton
    │   └── badges/                   # Badges tipados para todos los enums de estado
    ├── lib/
    │   ├── prisma.ts                 # Instancia singleton de PrismaClient
    │   ├── auth-guard.ts             # requireAuth(roles, options) con check en BD
    │   ├── audit.ts                  # Helpers para LogAuditoriaSistema
    │   ├── sanitize-dto.ts           # Omite costos/PII sensible según rol
    │   └── sound.ts                  # Web Audio API (bip éxito/error tras gesto de usuario)
    └── actions/
        ├── compras.actions.ts
        ├── recepcion.actions.ts
        ├── traslados.actions.ts
        ├── pedidos.actions.ts
        ├── despachos.actions.ts
        ├── rma.actions.ts
        └── admin.actions.ts
```

## 3. Patrones Críticos de Diseño

### 3.1 Guard de Sesión y Control de Inactividad (`src/lib/auth-guard.ts`)
Nunca confíes únicamente en los claims de un JWT para decisiones de autorización. Todo Server Action y Route Handler debe invocar `requireAuth(allowedRoles)`:
1. Lee la sesión activa de Auth.js.
2. Consulta al usuario en PostgreSQL (`select: { id, rol, activo, bodegaId, lastActivityAt }`).
3. Si `activo === false` o han pasado más de **8 horas** desde `lastActivityAt`, rechaza con `401 Unauthorized` y fuerza cierre de sesión.
4. Valida que el `rol` actual en BD esté incluido en `allowedRoles`.
5. Actualiza `lastActivityAt` de forma throttled (máximo 1 actualización cada 5 minutos para no saturar escrituras).
6. Si `rol === 'OPERADOR'`, exige que `bodegaId` no sea nulo y lo retorna como filtro obligatorio para toda consulta/mutación.

### 3.2 Transacciones Atómicas y Prevención de Condiciones de Carrera
Toda operación que cambie el estado de una `UnidadFisica` (picking, despacho, traslado, RMA, baja) debe envolverse en `prisma.$transaction` y usar `updateMany` con precondición:

```ts
const result = await tx.unidadFisica.updateMany({
  where: {
    id: unidad.id,
    estado: "DISPONIBLE",
    bodegaId: user.bodegaId,
  },
  data: {
    estado: "RESERVADO",
    pedidoVentaId: pedido.id,
  },
});

if (result.count !== 1) {
  throw new Error("CONCURRENCY_CONFLICT: La unidad ya fue asignada por otro operador.");
}
```

### 3.3 Separación de DTOs por Rol (`src/lib/sanitize-dto.ts`)
- Las consultas para `OPERADOR` y `POSTVENTA` usan `select` explícito en Prisma excluyendo `costoPromedio`, `costoAdquisicion` y `costoUnitario` desde la capa de base de datos, evitando que viajen en el payload de React Server Components o JSON.

### 3.4 Captura de Escáner (Zero-Mouse + Fallback Cámara)
- **Modo Principal (HID):** Input con foco automático que captura ráfagas de teclado terminadas en `Enter`.
- **Fallback Móvil:** Botón para abrir modal con `@yudiel/react-qr-scanner` (soporta QR, Code 128 y EAN-13).
- **Feedback Sonoro:** Los navegadores bloquean `AudioContext` hasta el primer clic; todas las pantallas operativas muestran un botón **"Iniciar turno / Activar sonido"** que desbloquea el audio y habilita el escaneo.
