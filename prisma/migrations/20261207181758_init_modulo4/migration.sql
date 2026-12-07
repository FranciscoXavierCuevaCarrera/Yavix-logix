-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'GERENTE', 'OPERADOR_BODEGA', 'OPERADOR_COMPRAS', 'OPERADOR_VENTAS', 'OPERADOR_POSTVENTA');

-- CreateEnum
CREATE TYPE "EstadoUnidad" AS ENUM ('EN_TRANSITO', 'DISPONIBLE', 'RESERVADA', 'DESPACHADA', 'EN_RMA', 'BAJA');

-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('INGRESO', 'RESERVA', 'LIBERACION_RESERVA', 'DESPACHO', 'TRASLADO_SALIDA', 'TRASLADO_ENTRADA', 'DEVOLUCION_RMA', 'BAJA', 'AJUSTE');

-- CreateTable
CREATE TABLE "Bodega" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bodega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ubicacion" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "descripcion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "bodegaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ubicacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadFisica" (
    "id" TEXT NOT NULL,
    "serial" TEXT NOT NULL,
    "imei" TEXT,
    "estado" "EstadoUnidad" NOT NULL DEFAULT 'DISPONIBLE',
    "costoUnitario" DECIMAL(12,2) NOT NULL,
    "productoId" TEXT NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "ubicacionId" TEXT,
    "proveedorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnidadFisica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockAccesorio" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "bodegaId" TEXT NOT NULL,
    "ubicacionId" TEXT,
    "cantidadDisponible" INTEGER NOT NULL DEFAULT 0,
    "cantidadReservada" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockAccesorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HistorialMovimiento" (
    "id" TEXT NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "estadoAnterior" "EstadoUnidad",
    "estadoNuevo" "EstadoUnidad",
    "bodegaOrigenId" TEXT,
    "bodegaDestinoId" TEXT,
    "referenciaTipo" TEXT,
    "referenciaId" TEXT,
    "observacion" TEXT,
    "unidadFisicaId" TEXT,
    "productoId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HistorialMovimiento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "esSerializado" BOOLEAN NOT NULL DEFAULT true,
    "stockMinimo" INTEGER NOT NULL DEFAULT 0,
    "costoPromedio" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proveedor" (
    "id" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Proveedor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Bodega_codigo_key" ON "Bodega"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Ubicacion_bodegaId_codigo_key" ON "Ubicacion"("bodegaId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_serial_key" ON "UnidadFisica"("serial");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadFisica_imei_key" ON "UnidadFisica"("imei");

-- CreateIndex
CREATE INDEX "UnidadFisica_productoId_bodegaId_estado_idx" ON "UnidadFisica"("productoId", "bodegaId", "estado");

-- CreateIndex
CREATE INDEX "StockAccesorio_productoId_bodegaId_idx" ON "StockAccesorio"("productoId", "bodegaId");

-- CreateIndex
CREATE INDEX "HistorialMovimiento_unidadFisicaId_createdAt_idx" ON "HistorialMovimiento"("unidadFisicaId", "createdAt");

-- CreateIndex
CREATE INDEX "HistorialMovimiento_productoId_createdAt_idx" ON "HistorialMovimiento"("productoId", "createdAt");

-- CreateIndex
CREATE INDEX "HistorialMovimiento_referenciaTipo_referenciaId_idx" ON "HistorialMovimiento"("referenciaTipo", "referenciaId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_sku_key" ON "Producto"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Proveedor_ruc_key" ON "Proveedor"("ruc");

-- AddForeignKey
ALTER TABLE "Ubicacion" ADD CONSTRAINT "Ubicacion_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_ubicacionId_fkey" FOREIGN KEY ("ubicacionId") REFERENCES "Ubicacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadFisica" ADD CONSTRAINT "UnidadFisica_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_bodegaId_fkey" FOREIGN KEY ("bodegaId") REFERENCES "Bodega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAccesorio" ADD CONSTRAINT "StockAccesorio_ubicacionId_fkey" FOREIGN KEY ("ubicacionId") REFERENCES "Ubicacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_unidadFisicaId_fkey" FOREIGN KEY ("unidadFisicaId") REFERENCES "UnidadFisica"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMovimiento" ADD CONSTRAINT "HistorialMovimiento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
