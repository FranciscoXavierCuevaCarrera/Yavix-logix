# Diseño de Base de Datos (DATABASE) — Yavix-Logix

## 1. Diagrama Entidad-Relación (Conceptual)

```text
[Proveedor] 1---* [OrdenCompra] 1---* [DetalleOrdenCompra] *---1 [Producto (SKU)]
                        |                                               |
                        +---1 [Bodega] *---* [Ubicacion]                | 1
                                   |                                    |
                                   +---1 [UnidadFisica (Serial/IMEI)] *-+
                                                |
                   +----------------------------+----------------------------+
                   |                            |                            |
            * [HistorialMovimiento]      * [DetallePedido]            * [CasoRMA]
                                                |                            |
                                         1 [PedidoVenta]              1 [Proveedor]
```

## 2. Esquema Prisma Completo (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Rol {
  GERENTE
  ADMIN
  COMPRAS
  OPERADOR
  POSTVENTA
}

enum EstadoUnidad {
  EN_TRANSITO
  DISPONIBLE
  RESERVADO
  DESPACHADO
  EN_RMA_CLIENTE
  EN_RMA_PROVEEDOR
  BAJA
}

enum EstadoOrdenCompra {
  BORRADOR
  PENDIENTE
  PARCIAL
  COMPLETADA
  CANCELADA
}

enum EstadoPedido {
  PENDIENTE_DESPACHO
  EN_PREPARACION
  DESPACHADO
  CANCELADO
}

enum EstadoRMA {
  RECIBIDO_CLIENTE
  EN_DIAGNOSTICO
  ENVIADO_PROVEEDOR
  RESUELTO_REEMPLAZO
  RESUELTO_NOTA_CREDITO
  RECHAZADO
}

model Usuario {
  id            String   @id @default(cuid())
  nombre        String
  email         String   @unique
  passwordHash  String
  rol           Rol
  activo        Boolean  @default(true)
  bodegaId      String?
  bodega        Bodega?  @relation(fields: [bodegaId], references: [id])
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  movimientos   HistorialMovimiento[]
  ordenesCompra OrdenCompra[]
  pedidos       PedidoVenta[]
  casosRMA      CasoRMA[]
}

model Bodega {
  id          String      @id @default(cuid())
  codigo      String      @unique // Ej: BOD-UIO-01
  nombre      String
  direccion   String
  activa      Boolean     @default(true)
  createdAt   DateTime    @default(now())

  usuarios    Usuario[]
  ubicaciones Ubicacion[]
  unidades    UnidadFisica[]
  accesorios  StockAccesorio[]
  pedidos     PedidoVenta[]
  compras     OrdenCompra[]
}

model Ubicacion {
  id        String   @id @default(cuid())
  bodegaId  String
  bodega    Bodega   @relation(fields: [bodegaId], references: [id])
  codigo    String   // Ej: A-01-N2 (Pasillo A, Estante 01, Nivel 2)
  createdAt DateTime @default(now())

  unidades  UnidadFisica[]

  @@unique([bodegaId, codigo])
}

model Proveedor {
  id            String        @id @default(cuid())
  ruc           String        @unique
  razonSocial   String
  contacto      String?
  email         String?
  telefono      String?
  activo        Boolean       @default(true)
  createdAt     DateTime      @default(now())

  ordenesCompra OrdenCompra[]
  unidades      UnidadFisica[]
  casosRMA      CasoRMA[]
}

model Producto {
  id             String   @id @default(cuid())
  sku            String   @unique
  nombre         String
  marca          String
  categoria      String
  requiereSerie  Boolean  @default(true)
  mesesGarantia  Int      @default(12)
  stockMinimo    Int      @default(5)
  costoPromedio  Decimal  @default(0) @db.Decimal(12, 2)
  precioVenta    Decimal  @default(0) @db.Decimal(12, 2)
  activo         Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  unidades       UnidadFisica[]
  stockAccesorio StockAccesorio[]
  detallesCompra DetalleOrdenCompra[]
  detallesPedido DetallePedido[]
}

model StockAccesorio {
  id         String   @id @default(cuid())
  productoId String
  producto   Producto @relation(fields: [productoId], references: [id])
  bodegaId   String
  bodega     Bodega   @relation(fields: [bodegaId], references: [id])
  cantidad   Int      @default(0)
  updatedAt  DateTime @updatedAt

  @@unique([productoId, bodegaId])
}

model UnidadFisica {
  id               String       @id @default(cuid())
  productoId       String
  producto         Producto     @relation(fields: [productoId], references: [id])
  numeroSerie      String       @unique
  imei             String?      @unique
  estado           EstadoUnidad @default(EN_TRANSITO)
  costoAdquisicion Decimal      @db.Decimal(12, 2)
  
  bodegaId         String
  bodega           Bodega       @relation(fields: [bodegaId], references: [id])
  ubicacionId      String?
  ubicacion        Ubicacion?   @relation(fields: [ubicacionId], references: [id])
  
  proveedorId      String
  proveedor        Proveedor    @relation(fields: [proveedorId], references: [id])
  ordenCompraId    String?
  ordenCompra      OrdenCompra? @relation(fields: [ordenCompraId], references: [id])
  pedidoVentaId    String?
  pedidoVenta      PedidoVenta? @relation(fields: [pedidoVentaId], references: [id])

  fechaIngreso     DateTime?
  fechaDespacho    DateTime?
  fechaFinGarantia DateTime?
  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  historial        HistorialMovimiento[]
  casosRMA         CasoRMA[]

  @@index([numeroSerie])
  @@index([imei])
  @@index([estado, bodegaId])
}

model OrdenCompra {
  id              String            @id @default(cuid())
  codigo          String            @unique // Ej: OC-2026-0001
  proveedorId     String
  proveedor       Proveedor         @relation(fields: [proveedorId], references: [id])
  bodegaDestinoId String
  bodegaDestino   Bodega            @relation(fields: [bodegaDestinoId], references: [id])
  creadoPorId     String
  creadoPor       Usuario           @relation(fields: [creadoPorId], references: [id])
  estado          EstadoOrdenCompra @default(PENDIENTE)
  observaciones   String?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  detalles        DetalleOrdenCompra[]
  unidades        UnidadFisica[]
}

model DetalleOrdenCompra {
  id                String      @id @default(cuid())
  ordenCompraId     String
  ordenCompra       OrdenCompra @relation(fields: [ordenCompraId], references: [id])
  productoId        String
  producto          Producto    @relation(fields: [productoId], references: [id])
  cantidadOrdenada  Int
  cantidadRecibida  Int         @default(0)
  costoUnitario     Decimal     @db.Decimal(12, 2)
}

model PedidoVenta {
  id               String       @id @default(cuid())
  codigo           String       @unique // Ej: PED-2026-0001
  clienteNombre    String
  clienteDocumento String
  clienteTelefono  String?
  clienteDireccion String
  bodegaId         String
  bodega           Bodega       @relation(fields: [bodegaId], references: [id])
  creadoPorId      String
  creadoPor        Usuario      @relation(fields: [creadoPorId], references: [id])
  estado           EstadoPedido @default(PENDIENTE_DESPACHO)
  transportista    String?
  guiaEnvio        String?
  fechaDespacho    DateTime?
  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  detalles         DetallePedido[]
  unidades         UnidadFisica[]
}

model DetallePedido {
  id             String      @id @default(cuid())
  pedidoVentaId  String
  pedidoVenta    PedidoVenta @relation(fields: [pedidoVentaId], references: [id])
  productoId     String
  producto       Producto    @relation(fields: [productoId], references: [id])
  cantidad       Int
  precioUnitario Decimal     @db.Decimal(12, 2)
}

model CasoRMA {
  id                  String       @id @default(cuid())
  codigo              String       @unique // Ej: RMA-2026-0001
  unidadFisicaId      String
  unidadFisica        UnidadFisica @relation(fields: [unidadFisicaId], references: [id])
  proveedorId         String
  proveedor           Proveedor    @relation(fields: [proveedorId], references: [id])
  atendidoPorId       String
  atendidoPor         Usuario      @relation(fields: [atendidoPorId], references: [id])
  estado              EstadoRMA    @default(RECIBIDO_CLIENTE)
  garantiaVigente     Boolean
  fallaReportada      String
  diagnostico         String?
  guiaRetornoProv     String?
  serialReemplazo     String?
  resolucionNotas     String?
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt
}

model HistorialMovimiento {
  id             String        @id @default(cuid())
  unidadFisicaId String
  unidadFisica   UnidadFisica  @relation(fields: [unidadFisicaId], references: [id])
  usuarioId      String
  usuario        Usuario       @relation(fields: [usuarioId], references: [id])
  accion         String        // Ej: RECEPCION_OC, DESPACHO_PEDIDO, TRASLADO, INGRESO_RMA, RETORNO_PROVEEDOR
  estadoAnterior EstadoUnidad?
  estadoNuevo    EstadoUnidad
  referencia     String?       // Código de OC, Pedido o RMA
  notas          String?
  createdAt      DateTime      @default(now())

  @@index([unidadFisicaId, createdAt])
}
```
