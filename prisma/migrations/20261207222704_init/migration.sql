-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('GERENTE', 'ADMIN', 'COMPRAS', 'OPERADOR', 'POSTVENTA');

-- CreateEnum
CREATE TYPE "EstadoUnidad" AS ENUM ('EN_TRANSITO', 'DISPONIBLE', 'RESERVADO', 'DESPACHADO', 'EN_RMA_CLIENTE', 'EN_RMA_PROVEEDOR', 'BAJA');

-- CreateEnum
CREATE TYPE "EstadoOrdenCompra" AS ENUM ('BORRADOR', 'PENDIENTE', 'PARCIAL', 'COMPLETADA', 'CANCELADA');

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
    "mesesGarantia" INTEGER NOT NULL DEFAULT 12,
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
    "cantidad" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockAccesorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadFisica" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "imei" TEXT,
    "estado" "EstadoUnidad" NOT NULL DEFAULT 'EN_TRANSITO',
    "costoAdquisicion" DECIMAL(12,2) NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "ubicacionId" TEXT,
    "proveedorId" TEXT NOT NULL,
    "ordenCompraId" TEXT,
    "pedidoVentaId" TEXT,
    "fechaIngreso" TIMESTAMP(3),
    "fechaDespacho" TIMESTAMP(3),
    "fechaFinGarantia" TIMESTAMP(3),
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
    "estado" "EstadoOrdenCompra" NOT NULL DEFAULT 'PENDIENTE',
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
CREATE TABLE "PedidoVenta" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteNombre" TEXT NOT NULL,
    "clienteDocumento" TEXT NOT NULL,
    "clienteTelefono" TEXT,
    "clienteDireccion" TEXT NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "creadoPorId" TEXT NOT NULL,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDIENTE_DESPACHO',
    "transportista" TEXT,
    "guiaEnvio" TEXT,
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
    "proveedorId" TEXT NOT NULL,
    "atendidoPorId" TEXT NOT NULL,
    "estado" "EstadoRMA" NOT NULL DEFAULT 'RECIBIDO_CLIENTE',
    "garantiaVigente" BOOLEAN NOT NULL,
    "fallaReportada" TEXT NOT NULL,
    "diagnostico" TEXT,
    "guiaRetornoProv" TEXT,
    "serialReemplazo" TEXT,
    "resolucionNotas" TEXT,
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
CREATE TABLE "Auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "referencia" TEXT,
    "detalles" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Auditoria_pkey" PRIMARY KEY ("id")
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
CREATE UNIQUE INDEX "UnidadFisica_numeroSerie_key" ON "UnidadFisica"("numeroSerie");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_imei_key" ON "UnidadFisica"("imei");

-- CreateIndex
CREATE INDEX "UnidadFisica_numeroSerie_idx" ON "UnidadFisica"("numeroSerie");

-- CreateIndex
CREATE INDEX "UnidadFisica_imei_idx" ON "UnidadFisica"("imei");

-- CreateIndex
CREATE INDEX "UnidadFisica_estado_bodegaId_idx" ON "UnidadFisica"("estado", "bodegaId");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenCompra_codigo_key" ON "OrdenCompra"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "PedidoVenta_codigo_key" ON "PedidoVenta"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "CasoRMA_codigo_key" ON "CasoRMA"("codigo");

-- CreateIndex
CREATE INDEX "HistorialMovimiento_unidadFisicaId_createdAt_idx" ON "HistorialMovimiento"("unidadFisicaId", "createdAt");

-- CreateIndex
CREATE INDEX "Auditoria_usuarioId_createdAt_idx" ON "Auditoria"("usuarioId", "createdAt");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ubicacion" ADD CONSTRAINT "Ubicacion_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
ALTER TABLE "PedidoVenta" ADD CONSTRAINT "PedidoVenta_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoVenta" ADD CONSTRAINT "PedidoVenta_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_pedidoVentaId_fkey" FOREIGN KEY ("pedidoVentaId") REFERENCES "PedidoVenta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_unidadFisicaId_fkey" FOREIGN KEY ("unidadFisicaId") REFERENCES "UnidadFisica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasoRMA" ADD CONSTRAINT "CasoRMA_atendidoPorId_fkey" FOREIGN KEY ("atendidoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_unidadFisicaId_fkey" FOREIGN KEY ("unidadFisicaId") REFERENCES "UnidadFisica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditoria" ADD CONSTRAINT "Auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
