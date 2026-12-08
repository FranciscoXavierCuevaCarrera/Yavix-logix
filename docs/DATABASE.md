# Diseño de Base de Datos (DATABASE) — Yavix-Logix

## 1. Diagrama Entidad-Relación

```text
[Proveedor] 1---* [OrdenCompra] 1---* [DetalleOrdenCompra] *---1 [Producto]
                        |                                           |
                        +---1 [Bodega] *---* [Ubicacion]            | 1
                                 |  |                               |
          [OrdenTraslado] *------+  +---1 [UnidadFisica] *----------+
                                                |
         +-----------------------+--------------+---------------+
         |                       |                              |
  * [HistorialMovimiento] * [DetallePedido]                * [CasoRMA]
                                 |                              |
                          1 [PedidoVenta]                1 [Proveedor]

[StockAccesorio] 1---* [MovimientoAccesorio]
[Usuario] 1---* [LogAuditoriaSistema]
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
  DISPONIBLE
  RESERVADO
  EN_TRANSITO
  DESPACHADO
  EN_RMA_CLIENTE
  EN_RMA_PROVEEDOR
  DEVUELTO_CLIENTE
  BAJA
}

enum EstadoOrdenCompra {
  BORRADOR
  APROBADA
  PARCIAL
  COMPLETADA
  CERRADA_PARCIAL
  CANCELADA
}

enum EstadoTraslado {
  PENDIENTE
  EN_TRANSITO
  RECIBIDA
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
  id               String    @id @default(cuid())
  nombre           String
  email            String    @unique
  passwordHash     String
  rol              Rol
  activo           Boolean   @default(true)
  bodegaId         String?
  bodega           Bodega?   @relation(fields: [bodegaId], references: [id])
  lastActivityAt   DateTime  @default(now())
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  movimientosUnidad    HistorialMovimiento[]
  movimientosAccesorio MovimientoAccesorio[]
  auditorias           LogAuditoriaSistema[]
  ordenesCompra        OrdenCompra[]
  trasladosCreados     OrdenTraslado[]       @relation("TrasladoCreadoPor")
  trasladosRecibidos   OrdenTraslado[]       @relation("TrasladoRecibidoPor")
  pedidosCreados       PedidoVenta[]         @relation("PedidoCreadoPor")
  pedidosDespachados   PedidoVenta[]         @relation("PedidoDespachadoPor")
  casosRMA             CasoRMA[]
}

model Bodega {
  id          String   @id @default(cuid())
  codigo      String   @unique // Ej: BOD-UIO-01
  nombre      String
  direccion   String
  activa      Boolean  @default(true)
  createdAt   DateTime @default(now())

  usuarios          Usuario[]
  ubicaciones       Ubicacion[]
  unidades          UnidadFisica[]
  accesorios        StockAccesorio[]
  pedidos           PedidoVenta[]
  compras           OrdenCompra[]
  trasladosOrigen   OrdenTraslado[]  @relation("TrasladoOrigen")
  trasladosDestino  OrdenTraslado[]  @relation("TrasladoDestino")
}

model Ubicacion {
  id        String   @id @default(cuid())
  bodegaId  String
  bodega    Bodega   @relation(fields: [bodegaId], references: [id])
  codigo    String   // Ej: A-01-N2 (Pasillo-Estante-Nivel)
  createdAt DateTime @default(now())

  unidades  UnidadFisica[]

  @@unique([bodegaId, codigo])
}

model Proveedor {
  id            String   @id @default(cuid())
  ruc           String   @unique
  razonSocial   String
  contacto      String?
  email         String?
  telefono      String?
  activo        Boolean  @default(true)
  createdAt     DateTime @default(now())

  ordenesCompra OrdenCompra[]
  unidades      UnidadFisica[]
  casosRMA      CasoRMA[]
}

model Producto {
  id                      String   @id @default(cuid())
  sku                     String   @unique
  nombre                  String
  marca                   String
  categoria               String
  requiereSerie           Boolean  @default(true)
  mesesGarantiaCliente    Int      @default(12)
  mesesGarantiaProveedor  Int      @default(12)
  stockMinimo             Int      @default(5)
  costoPromedio           Decimal  @default(0) @db.Decimal(12, 2)
  precioVenta             Decimal  @default(0) @db.Decimal(12, 2)
  activo                  Boolean  @default(true)
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt

  unidades          UnidadFisica[]
  stockAccesorio    StockAccesorio[]
  detallesCompra    DetalleOrdenCompra[]
  detallesPedido    DetallePedido[]
  detallesTraslado  DetalleTraslado[]
}

model StockAccesorio {
  id                 String   @id @default(cuid())
  productoId         String
  producto           Producto @relation(fields: [productoId], references: [id])
  bodegaId           String
  bodega             Bodega   @relation(fields: [bodegaId], references: [id])
  cantidadDisponible Int      @default(0)
  cantidadReservada  Int      @default(0)
  updatedAt          DateTime @updatedAt

  movimientos        MovimientoAccesorio[]

  @@unique([productoId, bodegaId])
}

model MovimientoAccesorio {
  id               String         @id @default(cuid())
  stockAccesorioId String
  stockAccesorio   StockAccesorio @relation(fields: [stockAccesorioId], references: [id])
  usuarioId        String
  usuario          Usuario        @relation(fields: [usuarioId], references: [id])
  accion           String         // RECEPCION_OC, RESERVA_PEDIDO, DESPACHO_PEDIDO, TRASLADO_SALIDA, TRASLADO_ENTRADA, AJUSTE
  cantidad         Int            // Positivo o negativo según movimiento
  saldoResultante  Int
  referencia       String?
  notas            String?
  createdAt        DateTime       @default(now())

  @@index([stockAccesorioId, createdAt])
}

model UnidadFisica {
  id                        String       @id @default(cuid())
  productoId                String
  producto                  Producto     @relation(fields: [productoId], references: [id])
  numeroSerie               String
  imei1                     String?      @unique
  imei2                     String?      @unique
  estado                    EstadoUnidad @default(DISPONIBLE)
  costoAdquisicion          Decimal      @db.Decimal(12, 2)

  bodegaId                  String
  bodega                    Bodega       @relation(fields: [bodegaId], references: [id])
  ubicacionId               String?
  ubicacion                 Ubicacion?   @relation(fields: [ubicacionId], references: [id])

  proveedorId               String
  proveedor                 Proveedor    @relation(fields: [proveedorId], references: [id])
  ordenCompraId             String?
  ordenCompra               OrdenCompra? @relation(fields: [ordenCompraId], references: [id])
  pedidoVentaId             String?
  pedidoVenta               PedidoVenta? @relation(fields: [pedidoVentaId], references: [id])

  fechaIngreso              DateTime     @default(now())
  fechaFinGarantiaProveedor DateTime?
  fechaDespacho             DateTime?
  fechaFinGarantiaCliente   DateTime?
  createdAt                 DateTime     @default(now())
  updatedAt                 DateTime     @updatedAt

  historial                 HistorialMovimiento[]
  casosRMAOriginal          CasoRMA[]    @relation("RMAUnidadOriginal")
  casosRMAReemplazo         CasoRMA[]    @relation("RMAUnidadReemplazo")

  @@unique([productoId, numeroSerie])
  @@index([numeroSerie])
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
  estado          EstadoOrdenCompra @default(BORRADOR)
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

model OrdenTraslado {
  id              String         @id @default(cuid())
  codigo          String         @unique // Ej: TR-2026-0001
  bodegaOrigenId  String
  bodegaOrigen    Bodega         @relation("TrasladoOrigen", fields: [bodegaOrigenId], references: [id])
  bodegaDestinoId String
  bodegaDestino   Bodega         @relation("TrasladoDestino", fields: [bodegaDestinoId], references: [id])
  creadoPorId     String
  creadoPor       Usuario        @relation("TrasladoCreadoPor", fields: [creadoPorId], references: [id])
  recibidoPorId   String?
  recibidoPor     Usuario?       @relation("TrasladoRecibidoPor", fields: [recibidoPorId], references: [id])
  estado          EstadoTraslado @default(PENDIENTE)
  fechaEnvio      DateTime?
  fechaRecepcion  DateTime?
  observaciones   String?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  detalles        DetalleTraslado[]
}

model DetalleTraslado {
  id               String        @id @default(cuid())
  ordenTrasladoId  String
  ordenTraslado    OrdenTraslado @relation(fields: [ordenTrasladoId], references: [id])
  productoId       String
  producto         Producto      @relation(fields: [productoId], references: [id])
  cantidad         Int
  cantidadRecibida Int           @default(0)
}

model PedidoVenta {
  id                     String       @id @default(cuid())
  codigo                 String       @unique // Ej: PED-2026-0001
  clienteNombre          String
  clienteDocumento       String
  clienteTelefono        String?
  clienteDireccion       String
  clienteAnonimizado     Boolean      @default(false)
  bodegaId               String
  bodega                 Bodega       @relation(fields: [bodegaId], references: [id])
  creadoPorId            String
  creadoPor              Usuario      @relation("PedidoCreadoPor", fields: [creadoPorId], references: [id])
  despachadoPorId        String?
  despachadoPor          Usuario?     @relation("PedidoDespachadoPor", fields: [despachadoPorId], references: [id])
  estado                 EstadoPedido @default(PENDIENTE_DESPACHO)
  transportista          String?
  guiaEnvio              String?
  fechaInicioPreparacion DateTime?
  fechaDespacho          DateTime?
  createdAt              DateTime     @default(now())
  updatedAt              DateTime     @updatedAt

  detalles               DetallePedido[]
  unidades               UnidadFisica[]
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
  id                       String        @id @default(cuid())
  codigo                   String        @unique // Ej: RMA-2026-0001
  unidadFisicaId           String
  unidadFisica             UnidadFisica  @relation("RMAUnidadOriginal", fields: [unidadFisicaId], references: [id])
  unidadReemplazoId        String?
  unidadReemplazo          UnidadFisica? @relation("RMAUnidadReemplazo", fields: [unidadReemplazoId], references: [id])
  proveedorId              String
  proveedor                Proveedor     @relation(fields: [proveedorId], references: [id])
  atendidoPorId            String
  atendidoPor              Usuario       @relation(fields: [atendidoPorId], references: [id])
  estado                   EstadoRMA     @default(RECIBIDO_CLIENTE)
  garantiaClienteVigente   Boolean
  garantiaProveedorVigente Boolean
  fallaReportada           String
  diagnostico              String?
  guiaRetornoProv          String?
  resolucionNotas          String?
  fechaEnvioProveedor      DateTime?
  fechaCierre              DateTime?
  fechaEntregaCliente      DateTime?
  createdAt                DateTime      @default(now())
  updatedAt                DateTime      @updatedAt
}

model HistorialMovimiento {
  id             String        @id @default(cuid())
  unidadFisicaId String
  unidadFisica   UnidadFisica  @relation(fields: [unidadFisicaId], references: [id])
  usuarioId      String
  usuario        Usuario       @relation(fields: [usuarioId], references: [id])
  accion         String        // RECEPCION_OC, RESERVA_PICKING, DESPACHO_PEDIDO, TRASLADO_SALIDA, TRASLADO_ENTRADA, INGRESO_RMA, RETORNO_PROVEEDOR, DEVUELTO_CLIENTE, BAJA_RMA, BAJA_MANUAL
  estadoAnterior EstadoUnidad?
  estadoNuevo    EstadoUnidad
  referencia     String?       // Código de OC, TR, PED o RMA
  notas          String?
  createdAt      DateTime      @default(now())

  @@index([unidadFisicaId, createdAt])
}

model LogAuditoriaSistema {
  id          String   @id @default(cuid())
  usuarioId   String
  usuario     Usuario  @relation(fields: [usuarioId], references: [id])
  rol         Rol
  modulo      String   // REPORTES, USUARIOS, CATALOGO, INVENTARIO, SEGURIDAD_LOPDP
  accion      String   // EXPORTAR_REPORTE, CAMBIO_ROL, DESACTIVAR_USUARIO, CAMBIO_COSTO_PRECIO, BAJA_MANUAL, ANONIMIZAR_PII
  entidad     String?
  entidadId   String?
  detalleJson Json?
  createdAt   DateTime @default(now())

  @@index([modulo, createdAt])
  @@index([usuarioId, createdAt])
}
```
