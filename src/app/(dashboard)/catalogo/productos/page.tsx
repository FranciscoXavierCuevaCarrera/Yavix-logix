
import { Rol } from "@prisma/client";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import ProductosLista from "./productos-lista";

export type ProductoListado = {
  id: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  precioVenta: string;
  activo: boolean;
};

export default async function ProductosPage() {
  const user = await requirePageAuth([
    Rol.GERENTE,
    Rol.ADMIN,
    Rol.COMPRAS,
    Rol.OPERADOR,
    Rol.POSTVENTA,
  ]);

  let productos: ProductoListado[] = [];
  let error: string | null = null;

  try {
    const productosDB = await prisma.producto.findMany({
      select: {
        id: true,
        sku: true,
        nombre: true,
        marca: true,
        categoria: true,
        requiereSerie: true,
        precioVenta: true,
        activo: true,
      },
      orderBy: {
        nombre: "asc",
      },
    });

    productos = productosDB.map((producto) => ({
      ...producto,
      precioVenta: producto.precioVenta.toString(),
    }));
  } catch {
    error = "Ocurrió un problema al consultar el catálogo. Intenta nuevamente.";
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">
        Listado de productos
      </h1>

      <p className="mt-2 mb-6 text-gray-500">
        Consulta los productos registrados en el sistema.
      </p>

      <ProductosLista
        productos={productos}
        error={error}
      />
    </main>
  );
}
