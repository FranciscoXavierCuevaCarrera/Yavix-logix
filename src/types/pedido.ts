
export type EstadoPedido =
    | "PENDIENTE_DESPACHO"
    | "EN_PREPARACION"
    | "DESPACHADO"
    | "CANCELADO";

export type Pedido = {
    id: string;
    codigo: string;
    clienteNombre: string;
    clienteDocumento: string;
    clienteTelefono: string;
    clienteDireccion: string;
    productoId: string;
    productoSku: string;
    productoNombre: string;
    cantidad: number;
    precioUnitario: number;
    total: number;
    estado: EstadoPedido;
    fechaCreacion: string;
    transportista?: string;
    guiaEnvio?: string;
    fechaDespacho?: string;
};

export type PedidoInput = {
    clienteNombre: string;
    clienteDocumento: string;
    clienteTelefono: string;
    clienteDireccion: string;
    productoId: string;
    cantidad: number;
};
