import type {
  Producto,
  ProductoInput,
  ProductoSinCostos,
} from "@/types/producto";

// Datos que recibe el servicio al crear o editar. El costo promedio y el estado
// son opcionales: el costo lo calcularán las compras en el backend.
type DatosProducto = Omit<ProductoInput, "costoPromedio" | "activo"> & {
  costoPromedio?: number;
  activo?: boolean;
};

// MOCK: datos de prueba para el servicio de productos.
// Cuando el backend esté listo, se reemplazan por llamadas a su API.
const productosMock: Producto[] = [
  {
    id: "prod-001",
    sku: "CEL-SAM-S24-256",
    nombre: "Smartphone Galaxy S24 256GB Negro",
    marca: "Samsung",
    categoria: "Celulares",
    requiereSerie: true,
    mesesGarantia: 12,
    stockMinimo: 8,
    costoPromedio: 680.0,
    precioVenta: 899.0,
    activo: true,
  },
  {
    id: "prod-002",
    sku: "LAP-LEN-TP14-G4",
    nombre: "Laptop ThinkPad E14 Gen 5 Core i7 16GB",
    marca: "Lenovo",
    categoria: "Laptops",
    requiereSerie: true,
    mesesGarantia: 24,
    stockMinimo: 4,
    costoPromedio: 890.0,
    precioVenta: 1180.0,
    activo: true,
  },
  {
    id: "prod-003",
    sku: "TAB-APP-IPAD10-64",
    nombre: "Tablet iPad 10ma Generación 64GB Wi-Fi",
    marca: "Apple",
    categoria: "Tablets",
    requiereSerie: true,
    mesesGarantia: 12,
    stockMinimo: 5,
    costoPromedio: 340.0,
    precioVenta: 449.0,
    activo: true,
  },
  {
    id: "prod-004",
    sku: "CON-SNY-PS5-SLIM",
    nombre: "Consola PlayStation 5 Slim 1TB Edición Estándar",
    marca: "Sony",
    categoria: "Consolas",
    requiereSerie: true,
    mesesGarantia: 12,
    stockMinimo: 3,
    costoPromedio: 465.0,
    precioVenta: 620.0,
    activo: true,
  },
  {
    id: "prod-005",
    sku: "ACC-ANK-CHG-65W",
    nombre: "Cargador Rápido USB-C GaN 65W",
    marca: "Anker",
    categoria: "Accesorios",
    requiereSerie: false,
    mesesGarantia: 6,
    stockMinimo: 20,
    costoPromedio: 18.5,
    precioVenta: 34.9,
    activo: true,
  },
  {
    id: "prod-006",
    sku: "ACC-SPG-FND-S24",
    nombre: "Funda Protectora Antigolpes Galaxy S24",
    marca: "Spigen",
    categoria: "Accesorios",
    requiereSerie: false,
    mesesGarantia: 3,
    stockMinimo: 25,
    costoPromedio: 9.0,
    precioVenta: 22.0,
    activo: true,
  },
];

let siguienteConsecutivo = 7;

export async function obtenerProductos(): Promise<Producto[]> {
  return productosMock.map((producto) => ({ ...producto }));
}

export async function obtenerProductosSinCostos(): Promise<
  ProductoSinCostos[]
> {
  return productosMock.map((producto) => ({
    id: producto.id,
    sku: producto.sku,
    nombre: producto.nombre,
    marca: producto.marca,
    categoria: producto.categoria,
    requiereSerie: producto.requiereSerie,
    mesesGarantia: producto.mesesGarantia,
    stockMinimo: producto.stockMinimo,
    precioVenta: producto.precioVenta,
    activo: producto.activo,
  }));
}

export async function obtenerProductoPorId(
  id: string
): Promise<Producto | null> {
  const encontrado = productosMock.find((producto) => producto.id === id);

  return encontrado ? { ...encontrado } : null;
}

export async function crearProducto(datos: DatosProducto): Promise<Producto> {
  const skuExistente = productosMock.some(
    (producto) => producto.sku === datos.sku
  );

  if (skuExistente) {
    throw new Error("Ya existe un producto con ese SKU");
  }

  const { costoPromedio, activo, ...resto } = datos;

  const nuevoProducto: Producto = {
    id: `prod-${String(siguienteConsecutivo).padStart(3, "0")}`,
    ...resto,
    // MOCK: si no llega costo, queda en 0 hasta que las compras lo calculen.
    costoPromedio: costoPromedio ?? 0,
    // Si el formulario no manda estado, el producto nuevo queda activo.
    activo: activo ?? true,
  };

  siguienteConsecutivo += 1;
  productosMock.push(nuevoProducto);

  return { ...nuevoProducto };
}

export async function actualizarProducto(
  id: string,
  datos: DatosProducto
): Promise<Producto> {
  const indice = productosMock.findIndex((producto) => producto.id === id);

  if (indice === -1) {
    throw new Error("Producto no encontrado");
  }

  const skuExistente = productosMock.some(
    (producto) => producto.sku === datos.sku && producto.id !== id
  );

  if (skuExistente) {
    throw new Error("Ya existe otro producto con ese SKU");
  }

  const { costoPromedio, activo, ...resto } = datos;
  const actual = productosMock[indice];

  const actualizado: Producto = {
    ...actual,
    ...resto,
    // Si no llegan costo o estado, se conservan los que ya tenía el producto.
    costoPromedio: costoPromedio ?? actual.costoPromedio,
    activo: activo ?? actual.activo,
  };

  productosMock[indice] = actualizado;

  return { ...actualizado };
}