
import type { EstadoPedido, Pedido, PedidoInput } from "@/types/pedido";
import { obtenerProductoPorId } from "@/lib/services/productos.service";
import { despacharUnidades } from "@/lib/services/inventario.service";

// MOCK: servicio temporal con datos en memoria para pruebas del frontend.
// Pendiente de conectar con el servicio real del backend.

let pedidos: Pedido[] = [
    {
        id: "pedido-001",
        codigo: "PED-2026-0001",
        clienteNombre: "Cliente de Prueba 001",
        clienteDocumento: "0000000000",
        clienteTelefono: "0000000000",
        clienteDireccion: "Direccion ficticia - solo de pruebas",
        productoId: "prod-001",
        productoSku: "CEL-SAM-S24-256",
        productoNombre: "Smartphone Galaxy S24 256GB Negro",
        cantidad: 1,
        precioUnitario: 899,
        total: 899,
        estado: "PENDIENTE_DESPACHO",
        fechaCreacion: new Date().toISOString(),
    },
    {
        id: "pedido-002",
        codigo: "PED-2026-0002",
        clienteNombre: "Cliente de Prueba 002",
        clienteDocumento: "1111111111",
        clienteTelefono: "1111111111",
        clienteDireccion: "Direccion ficticia - solo de pruebas",
        productoId: "prod-005",
        productoSku: "ACC-ANK-CHG-65W",
        productoNombre: "Cargador Anker 65W",
        cantidad: 2,
        precioUnitario: 34.9,
        total: 69.8,
        estado: "DESPACHADO",
        fechaCreacion: new Date().toISOString(),
    },
];

export async function obtenerPedidos(): Promise<Pedido[]> {
    return [...pedidos];
}

export async function crearPedido(datos: PedidoInput): Promise<Pedido> {
    const producto = await obtenerProductoPorId(datos.productoId);

    if (!producto || !producto.activo) {
        throw new Error("El producto seleccionado no esta disponible.");
    }

    const siguienteNumero = pedidos.length + 1;
    const codigo = `PED-2026-${String(siguienteNumero).padStart(4, "0")}`;

    const nuevoPedido: Pedido = {
        id: `pedido-${Date.now()}`,
        codigo,
        clienteNombre: datos.clienteNombre,
        clienteDocumento: datos.clienteDocumento,
        clienteTelefono: datos.clienteTelefono,
        clienteDireccion: datos.clienteDireccion,
        productoId: producto.id,
        productoSku: producto.sku,
        productoNombre: producto.nombre,
        cantidad: datos.cantidad,
        precioUnitario: producto.precioVenta,
        total: producto.precioVenta * datos.cantidad,
        estado: "PENDIENTE_DESPACHO",
        fechaCreacion: new Date().toISOString(),
    };

    pedidos = [nuevoPedido, ...pedidos];

    return nuevoPedido;
}

export async function cancelarPedido(id: string): Promise<Pedido> {
    const pedido = pedidos.find((item) => item.id === id);

    if (!pedido) {
        throw new Error("No se encontro el pedido.");
    }

    if (pedido.estado === "DESPACHADO" || pedido.estado === "CANCELADO") {
        throw new Error("Este pedido no se puede cancelar.");
    }

    pedido.estado = "CANCELADO";

    return pedido;
}

export async function cambiarEstadoPedido(
    id: string,
    estado: EstadoPedido
): Promise<Pedido> {
    const pedido = pedidos.find((item) => item.id === id);

    if (!pedido) {
        throw new Error("No se encontro el pedido.");
    }

    if (pedido.estado !== "PENDIENTE_DESPACHO") {
        throw new Error("El pedido no esta pendiente de preparacion.");
    }

    if (estado !== "EN_PREPARACION") {
        throw new Error("El estado solicitado no es valido para esta operacion.");
    }

    pedido.estado = estado;

    return { ...pedido };
}

export async function despacharPedido(
    id: string,
    datos: {
        transportista: string;
        guia: string;
        series: string[];
    }
): Promise<Pedido> {
    const pedido = pedidos.find((item) => item.id === id);

    if (!pedido) {
        throw new Error("No se encontro el pedido.");
    }

    if (pedido.estado !== "EN_PREPARACION") {
        throw new Error("El pedido debe estar en preparacion para despacharse.");
    }

    if (!datos.transportista.trim()) {
        throw new Error("Ingresa el nombre del transportista.");
    }

    if (!datos.guia.trim()) {
        throw new Error("Ingresa el numero de guia.");
    }

    if (datos.series.length !== pedido.cantidad) {
        throw new Error(
            `Debes escanear exactamente ${pedido.cantidad} unidad(es).`
        );
    }

    await despacharUnidades(datos.series, pedido.productoId);

    pedido.estado = "DESPACHADO";
    pedido.transportista = datos.transportista.trim();
    pedido.guiaEnvio = datos.guia.trim();
    pedido.fechaDespacho = new Date().toISOString();

    return { ...pedido };
}
