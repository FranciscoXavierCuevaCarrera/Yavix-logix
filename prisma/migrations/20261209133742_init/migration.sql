-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('GERENTE', 'ADMIN', 'COMPRAS', 'OPERADOR', 'POSTVENTA');

-- CreateEnum
CREATE TYPE "EstadoUnidad" AS ENUM ('DISPONIBLE', 'RESERVADO', 'EN_TRANSITO', 'DESPACHADO', 'EN_RMA_CLIENTE', 'EN_RMA_PROVEEDOR', 'DEVUELTO_CLIENTE', 'BAJA');

-- CreateEnum
CREATE TYPE "EstadoOrdenCompra" AS ENUM ('BORRADOR', 'APROBADA', 'PARCIAL', 'COMPLETADA', 'CERRADA_PARCIAL', 'CANCELADA');

-- CreateEnum
CREATE TYPE "EstadoTraslado" AS ENUM ('PENDIENTE', 'EN_TRANSITO', 'RECIBIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('PENDIENTE_DESPACHO', 'EN_PREPARACION', 'DESPACHADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "EstadoRMA" AS ENUM ('RECIBIDO_CLIENTE', 'EN_DIAGNOSTICO', 'ENVIADO_PROVEEDOR', 'RESUELTO_REEMPLAZO', 'RESUELTO_NOTA_CREDITO', 'RECHAZADO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "bodegaId" TEXT,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bodega" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bodega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ubicacion" (
    "id" TEXT NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ubicacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proveedor" (
    "id" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "contacto" TEXT,
    "email" TEXT,
    "telefono" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Proveedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "requiereSerie" BOOLEAN NOT NULL DEFAULT true,
    "mesesGarantiaCliente" INTEGER NOT NULL DEFAULT 12,
    "mesesGarantiaProveedor" INTEGER NOT NULL DEFAULT 12,
    "stockMinimo" INTEGER NOT NULL DEFAULT 5,
    "costoPromedio" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "precioVenta" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockAccesorio" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "cantidadDisponible" INTEGER NOT NULL DEFAULT 0,
    "cantidadReservada" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockAccesorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimientoAccesorio" (
    "id" TEXT NOT NULL,
    "stockAccesorioId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "saldoResultante" INTEGER NOT NULL,
    "referencia" TEXT,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoAccesorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadFisica" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "imei1" TEXT,
    "imei2" TEXT,
    "estado" "EstadoUnidad" NOT NULL DEFAULT 'DISPONIBLE',
    "costoAdquisicion" DECIMAL(12,2) NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "ubicacionId" TEXT,
    "proveedorId" TEXT NOT NULL,
    "ordenCompraId" TEXT,
    "pedidoVentaId" TEXT,
    "fechaIngreso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFinGarantiaProveedor" TIMESTAMP(3),
    "fechaDespacho" TIMESTAMP(3),
    "fechaFinGarantiaCliente" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnidadFisica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenCompra" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "proveedorId" TEXT NOT NULL,
    "bodegaDestinoId" TEXT NOT NULL,
    "creadoPorId" TEXT NOT NULL,
    "estado" "EstadoOrdenCompra" NOT NULL DEFAULT 'BORRADOR',
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrdenCompra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetalleOrdenCompra" (
    "id" TEXT NOT NULL,
    "ordenCompraId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidadOrdenada" INTEGER NOT NULL,
    "cantidadRecibida" INTEGER NOT NULL DEFAULT 0,
    "costoUnitario" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "DetalleOrdenCompra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenTraslado" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "bodegaOrigenId" TEXT NOT NULL,
    "bodegaDestinoId" TEXT NOT NULL,
    "creadoPorId" TEXT NOT NULL,
    "recibidoPorId" TEXT,
    "estado" "EstadoTraslado" NOT NULL DEFAULT 'PENDIENTE',
    "fechaEnvio" TIMESTAMP(3),
    "fechaRecepcion" TIMESTAMP(3),
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrdenTraslado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetalleTraslado" (
    "id" TEXT NOT NULL,
    "ordenTrasladoId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "cantidadRecibida" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DetalleTraslado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoVenta" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteNombre" TEXT NOT NULL,
    "clienteDocumento" TEXT NOT NULL,
    "clienteTelefono" TEXT,
    "clienteDireccion" TEXT NOT NULL,
    "clienteAnonimizado" BOOLEAN NOT NULL DEFAULT false,
    "bodegaId" TEXT NOT NULL,
    "creadoPorId" TEXT NOT NULL,
    "despachadoPorId" TEXT,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDIENTE_DESPACHO',
    "transportista" TEXT,
    "guiaEnvio" TEXT,
    "fechaInicioPreparacion" TIMESTAMP(3),
    "fechaDespacho" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoVenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetallePedido" (
    "id" TEXT NOT NULL,
    "pedidoVentaId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "DetallePedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CasoRMA" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "unidadFisicaId" TEXT NOT NULL,
    "unidadReemplazoId" TEXT,
    "proveedorId" TEXT NOT NULL,
    "atendidoPorId" TEXT NOT NULL,
    "estado" "EstadoRMA" NOT NULL DEFAULT 'RECIBIDO_CLIENTE',
    "garantiaClienteVigente" BOOLEAN NOT NULL,
    "garantiaProveedorVigente" BOOLEAN NOT NULL,
    "fallaReportada" TEXT NOT NULL,
    "diagnostico" TEXT,
    "guiaRetornoProv" TEXT,
    "resolucionNotas" TEXT,
    "fechaEnvioProveedor" TIMESTAMP(3),
    "fechaCierre" TIMESTAMP(3),
    "fechaEntregaCliente" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CasoRMA_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HistorialMovimiento" (
    "id" TEXT NOT NULL,
    "unidadFisicaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "estadoAnterior" "EstadoUnidad",
    "estadoNuevo" "EstadoUnidad" NOT NULL,
    "referencia" TEXT,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HistorialMovimiento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogAuditoriaSistema" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "modulo" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "entidad" TEXT,
    "entidadId" TEXT,
    "detalleJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAuditoriaSistema_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Bodega_codigo_key" ON "Bodega"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Ubicacion_bodegaId_codigo_key" ON "Ubicacion"("bodegaId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Proveedor_ruc_key" ON "Proveedor"("ruc");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_sku_key" ON "Producto"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "StockAccesorio_productoId_bodegaId_key" ON "StockAccesorio"("productoId", "bodegaId");

-- CreateIndex
CREATE INDEX "MovimientoAccesorio_stockAccesorioId_createdAt_idx" ON "MovimientoAccesorio"("stockAccesorioId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_imei1_key" ON "UnidadFisica"("imei1");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_imei2_key" ON "UnidadFisica"("imei2");

-- CreateIndex
CREATE INDEX "UnidadFisica_numeroSerie_idx" ON "UnidadFisica"("numeroSerie");

-- CreateIndex
CREATE INDEX "UnidadFisica_estado_bodegaId_idx" ON "UnidadFisica"("estado", "bodegaId");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_productoId_numeroSerie_key" ON "UnidadFisica"("productoId", "numeroSerie");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenCompra_codigo_key" ON "OrdenCompra"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenTraslado_codigo_key" ON "OrdenTraslado"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "PedidoVenta_codigo_key" ON "PedidoVenta"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "CasoRMA_codigo_key" ON "CasoRMA"("codigo");

-- CreateIndex
CREATE INDEX "HistorialMovimiento_unidadFisicaId_createdAt_idx" ON "HistorialMovimiento"("unidadFisicaId", "createdAt");

-- CreateIndex
CREATE INDEX "LogAuditoriaSistema_modulo_createdAt_idx" ON "LogAuditoriaSistema"("modulo", "createdAt");

-- CreateIndex
CREATE INDEX "LogAuditoriaSistema_usuarioId_createdAt_idx" ON "LogAuditoriaSistema"("usuarioId", "createdAt");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ubicacion" ADD CONSTRAINT "Ubicacion_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoAccesorio" ADD CONSTRAINT "MovimientoAccesorio_stockAccesorioId_fkey" FOREIGN KEY ("stockAccesorioId") REFERENCES "StockAccesorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoAccesorio" ADD CONSTRAINT "MovimientoAccesorio_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_ubicacionId_fkey" FOREIGN KEY ("ubicacionId") REFERENCES "Ubicacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_ordenCompraId_fkey" FOREIGN KEY ("ordenCompraId") REFERENCES "OrdenCompra"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_pedidoVentaId_fkey" FOREIGN KEY ("pedidoVentaId") REFERENCES "PedidoVenta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_bodegaDestinoId_fkey" FOREIGN KEY ("bodegaDestinoId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetalleOrdenCompra" ADD CONSTRAINT "DetalleOrdenCompra_ordenCompraId_fkey" FOREIGN KEY ("ordenCompraId") REFERENCES "OrdenCompra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetalleOrdenCompra" ADD CONSTRAINT "DetalleOrdenCompra_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTraslado" ADD CONSTRAINT "OrdenTraslado_bodegaOrigenId_fkey" FOREIGN KEY ("bodegaOrigenId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTraslado" ADD CONSTRAINT "OrdenTraslado_bodegaDestinoId_fkey" FOREIGN KEY ("bodegaDestinoId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTraslado" ADD CONSTRAINT "OrdenTraslado_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTraslado" ADD CONSTRAINT "OrdenTraslado_recibidoPorId_fkey" FOREIGN KEY ("recibidoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetalleTraslado" ADD CONSTRAINT "DetalleTraslado_ordenTrasladoId_fkey" FOREIGN KEY ("ordenTrasladoId") REFERENCES "OrdenTraslado"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetalleTraslado" ADD CONSTRAINT "DetalleTraslado_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoVenta" ADD CONSTRAINT "PedidoVenta_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoVenta" ADD CONSTRAINT "PedidoVenta_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoVenta" ADD CONSTRAINT "PedidoVenta_despachadoPorId_fkey" FOREIGN KEY ("despachadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_pedidoVentaId_fkey" FOREIGN KEY ("pedidoVentaId") REFERENCES "PedidoVenta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_unidadFisicaId_fkey" FOREIGN KEY ("unidadFisicaId") REFERENCES "UnidadFisica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_unidadReemplazoId_fkey" FOREIGN KEY ("unidadReemplazoId") REFERENCES "UnidadFisica"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_atendidoPorId_fkey" FOREIGN KEY ("atendidoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_unidadFisicaId_fkey" FOREIGN KEY ("unidadFisicaId") REFERENCES "UnidadFisica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAuditoriaSistema" ADD CONSTRAINT "LogAuditoriaSistema_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
