
export type EstadoPedido =
    | "PENDIENTE_DESPACHO"
    | "EN_PREPARACION"
    | "DESPACHADO"
    | "CANCELADO";

export type Pedido = {
    id: string;
    codigo: string;
    bodegaId: string;
    clienteNombre: string;
    clienteDocumento: string;
    clienteTelefono: string;
    clienteDireccion: string;
    clienteCiudad: string;
    productoId: string;
    productoSku: string;
    productoNombre: string;
    cantidad: number;
    precioUnitario: number;
    total: number;
    estado: EstadoPedido;
    fechaCreacion: string;
    fechaInicioPreparacion?: string;
    transportista?: string;
    guiaEnvio?: string;
    fechaDespacho?: string;
    despachadoPorId?: string;
};

export type PedidoInput = {
    clienteNombre: string;
    clienteDocumento: string;
    clienteTelefono: string;
    clienteDireccion: string;
    clienteCiudad: string;
    bodegaId?: string;
    productoId: string;
    cantidad: number;
};

// Proyección segura para /despachos: excluye documento, dirección completa, precios y totales.
export type PedidoDespacho = {
    id: string;
    codigo: string;
    bodegaId: string;
    clienteNombre: string;
    clienteTelefono: string;
    clienteCiudad: string;
    productoId: string;
    productoSku: string;
    productoNombre: string;
    requiereSerie: boolean;
    cantidad: number;
    estado: EstadoPedido;
    fechaCreacion: string;
    fechaInicioPreparacion?: string;
    transportista?: string;
    guiaEnvio?: string;
    fechaDespacho?: string;
    seriesReservadas: string[];
    stockDisponibleBodega?: number;
    stockReservadoBodega?: number;
};

export type ResumenDespacho = {
    pedidoId: string;
    pedidoCodigo: string;
    productoNombre: string;
    productoSku: string;
    requiereSerie: boolean;
    cantidad: number;
    transportista: string;
    guiaEnvio: string;
    series: string[];
    fechaDespacho: string;
};
