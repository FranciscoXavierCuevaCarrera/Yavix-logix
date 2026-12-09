import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Rol } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

if (process.env.NODE_ENV === "production") {
  throw new Error("Seed bloqueado en producción");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL no está configurada en el entorno.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const BCRYPT_COST = 12;
const DEFAULT_TEST_PASSWORD = "Yavix2026!";

async function main(): Promise<void> {
  // 1. Bodegas y ubicaciones
  const bodegasData = [
    {
      codigo: "BOD-UIO-01",
      nombre: "Bodega Matriz Quito",
      direccion: "Av. Amazonas N34-120 y Corea, Quito",
    },
    {
      codigo: "BOD-GYE-01",
      nombre: "Bodega Sucursal Guayaquil",
      direccion: "Av. Francisco de Orellana Mz. 102, Guayaquil",
    },
  ];

  const bodegas = [];
  for (const data of bodegasData) {
    const bodega = await prisma.bodega.upsert({
      where: { codigo: data.codigo },
      update: {
        nombre: data.nombre,
        direccion: data.direccion,
        activa: true,
      },
      create: data,
    });

    for (const codigoUbicacion of ["A-01-N1", "A-01-N2"]) {
      await prisma.ubicacion.upsert({
        where: {
          bodegaId_codigo: {
            bodegaId: bodega.id,
            codigo: codigoUbicacion,
          },
        },
        update: {},
        create: {
          bodegaId: bodega.id,
          codigo: codigoUbicacion,
        },
      });
    }

    bodegas.push(bodega);
  }

  const bodegaUio = bodegas.find((b) => b.codigo === "BOD-UIO-01");
  if (!bodegaUio) {
    throw new Error("No se pudo crear o recuperar la bodega BOD-UIO-01");
  }

  // 2. Usuarios de prueba (uno por cada rol)
  const passwordHash = await bcrypt.hash(DEFAULT_TEST_PASSWORD, BCRYPT_COST);

  const usuariosData: Array<{
    nombre: string;
    email: string;
    rol: Rol;
    bodegaId: string | null;
  }> = [
    {
      nombre: "Carlos Mendoza (Gerente)",
      email: "gerente@yavix.local",
      rol: Rol.GERENTE,
      bodegaId: null,
    },
    {
      nombre: "Lucía Paredes (Admin)",
      email: "admin@yavix.local",
      rol: Rol.ADMIN,
      bodegaId: null,
    },
    {
      nombre: "Andrea Salazar (Compras)",
      email: "compras@yavix.local",
      rol: Rol.COMPRAS,
      bodegaId: null,
    },
    {
      nombre: "Mateo Viteri (Operador UIO)",
      email: "operador@yavix.local",
      rol: Rol.OPERADOR,
      bodegaId: bodegaUio.id,
    },
    {
      nombre: "Sofía Cevallos (Postventa)",
      email: "postventa@yavix.local",
      rol: Rol.POSTVENTA,
      bodegaId: null,
    },
  ];

  for (const user of usuariosData) {
    await prisma.usuario.upsert({
      where: { email: user.email },
      update: {
        nombre: user.nombre,
        rol: user.rol,
        bodegaId: user.bodegaId,
        activo: true,
        passwordHash,
      },
      create: {
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        bodegaId: user.bodegaId,
        passwordHash,
      },
    });
  }

  // 3. Proveedores
  const proveedoresData = [
    {
      ruc: "1790012345001",
      razonSocial: "Importadora TechAndes S.A.",
      contacto: "Roberto Andrade",
      email: "ventas@techandes.ec",
      telefono: "+593 2 245 8900",
    },
    {
      ruc: "0991234567001",
      razonSocial: "Distribuidora Digital del Pacífico Cía. Ltda.",
      contacto: "Valeria Morales",
      email: "compras@digitalpacifico.ec",
      telefono: "+593 4 268 4120",
    },
  ];

  for (const prov of proveedoresData) {
    await prisma.proveedor.upsert({
      where: { ruc: prov.ruc },
      update: {
        razonSocial: prov.razonSocial,
        contacto: prov.contacto,
        email: prov.email,
        telefono: prov.telefono,
        activo: true,
      },
      create: prov,
    });
  }

  // 4. Productos (2 serializados + 2 accesorios)
  const productosData = [
    {
      sku: "LAP-DELL-5440",
      nombre: "Laptop Dell Latitude 5440 16GB/512GB",
      marca: "Dell",
      categoria: "Computación",
      requiereSerie: true,
      mesesGarantiaCliente: 12,
      mesesGarantiaProveedor: 12,
      stockMinimo: 5,
      costoPromedio: "850.00",
      precioVenta: "1120.00",
    },
    {
      sku: "CEL-SAM-A55",
      nombre: "Smartphone Samsung Galaxy A55 5G 256GB",
      marca: "Samsung",
      categoria: "Telefonía",
      requiereSerie: true,
      mesesGarantiaCliente: 12,
      mesesGarantiaProveedor: 12,
      stockMinimo: 10,
      costoPromedio: "320.00",
      precioVenta: "439.00",
    },
    {
      sku: "ACC-ANK-65W",
      nombre: "Cargador Anker USB-C GaN 65W",
      marca: "Anker",
      categoria: "Accesorios",
      requiereSerie: false,
      mesesGarantiaCliente: 6,
      mesesGarantiaProveedor: 12,
      stockMinimo: 15,
      costoPromedio: "22.50",
      precioVenta: "39.90",
    },
    {
      sku: "ACC-LOG-M185",
      nombre: "Mouse Inalámbrico Logitech M185",
      marca: "Logitech",
      categoria: "Periféricos",
      requiereSerie: false,
      mesesGarantiaCliente: 6,
      mesesGarantiaProveedor: 12,
      stockMinimo: 20,
      costoPromedio: "11.00",
      precioVenta: "19.50",
    },
  ];

  for (const prod of productosData) {
    await prisma.producto.upsert({
      where: { sku: prod.sku },
      update: {
        nombre: prod.nombre,
        marca: prod.marca,
        categoria: prod.categoria,
        requiereSerie: prod.requiereSerie,
        mesesGarantiaCliente: prod.mesesGarantiaCliente,
        mesesGarantiaProveedor: prod.mesesGarantiaProveedor,
        stockMinimo: prod.stockMinimo,
        costoPromedio: prod.costoPromedio,
        precioVenta: prod.precioVenta,
        activo: true,
      },
      create: prod,
    });
  }

  console.log(
    "Seed completado: 2 bodegas, 4 ubicaciones, 5 usuarios, 2 proveedores y 4 productos."
  );
}

main()
  .catch((error: unknown) => {
    console.error("Error ejecutando seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
