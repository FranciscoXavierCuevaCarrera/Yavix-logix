import type { Pedido } from "@/types/pedido";
import type { StockAccesorio, UnidadFisica } from "@/types/unidad-fisica";

/**
 * MOCK compartido en memoria del servidor (solo para desarrollo/demostración).
 * No es una base de datos persistente: los cambios se mantienen entre módulos
 * mientras el servidor esté activo y se reinician al reiniciar el proceso.
 * Este módulo nunca debe importarse desde componentes cliente.
 */
export type AlmacenMock = {
  pedidos: Pedido[];
  unidades: UnidadFisica[];
  stockAccesorios: StockAccesorio[];
  siguienteConsecutivoUnidad: number;
  siguienteConsecutivoPedido: number;
};

function crearDatosIniciales(): AlmacenMock {
  const ahora = new Date().toISOString();

  return {
    pedidos: [
      {
        id: "pedido-001",
        codigo: "PED-2026-0001",
        bodegaId: "bod-001",
        clienteNombre: "Cliente de Prueba 001",
        clienteDocumento: "0000000000",
        clienteTelefono: "0990000001",
        clienteDireccion: "Dirección ficticia 001 - solo de pruebas",
        clienteCiudad: "Quito",
        productoId: "prod-001",
        productoSku: "CEL-SAM-S24-256",
        productoNombre: "Smartphone Galaxy S24 256GB Negro",
        cantidad: 1,
        precioUnitario: 899,
        total: 899,
        estado: "PENDIENTE_DESPACHO",
        fechaCreacion: ahora,
      },
      {
        id: "pedido-002",
        codigo: "PED-2026-0002",
        bodegaId: "bod-001",
        clienteNombre: "Cliente de Prueba 002",
        clienteDocumento: "1111111111",
        clienteTelefono: "0990000002",
        clienteDireccion: "Dirección ficticia 002 - solo de pruebas",
        clienteCiudad: "Quito",
        productoId: "prod-005",
        productoSku: "ACC-ANK-CHG-65W",
        productoNombre: "Cargador Rápido USB-C GaN 65W",
        cantidad: 2,
        precioUnitario: 34.9,
        total: 69.8,
        estado: "DESPACHADO",
        fechaCreacion: ahora,
        fechaInicioPreparacion: ahora,
        transportista: "Transportista Demo",
        guiaEnvio: "GUIA-DEMO-0002",
        fechaDespacho: ahora,
        despachadoPorId: "usr-004",
      },
      {
        id: "pedido-003",
        codigo: "PED-2026-0003",
        bodegaId: "bod-001",
        clienteNombre: "Cliente de Prueba 003",
        clienteDocumento: "2222222222",
        clienteTelefono: "0990000003",
        clienteDireccion: "Dirección ficticia 003 - solo de pruebas",
        clienteCiudad: "Guayaquil",
        productoId: "prod-005",
        productoSku: "ACC-ANK-CHG-65W",
        productoNombre: "Cargador Rápido USB-C GaN 65W",
        cantidad: 2,
        precioUnitario: 34.9,
        total: 69.8,
        estado: "PENDIENTE_DESPACHO",
        fechaCreacion: ahora,
      },
    ],
    unidades: [
      {
        id: "uni-001",
        productoId: "prod-001",
        numeroSerie: "SN-A1B2C3D4E5",
        imei: "356938035643809",
        compraId: null,
        pedidoVentaId: null,
        estado: "DISPONIBLE",
        bodegaId: "bod-001",
        ubicacionId: "UIO-01-A-03",
        fechaIngreso: "2026-11-10",
        fechaFinGarantia: null,
        costoAdquisicion: 680,
      },
      {
        id: "uni-002",
        productoId: "prod-001",
        numeroSerie: "SN-F6G7H8I9J0",
        imei: "356938035643817",
        compraId: null,
        pedidoVentaId: null,
        estado: "DISPONIBLE",
        bodegaId: "bod-001",
        ubicacionId: "UIO-01-A-03",
        fechaIngreso: "2026-11-10",
        fechaFinGarantia: null,
        costoAdquisicion: 680,
      },
      {
        id: "uni-003",
        productoId: "prod-002",
        numeroSerie: "SN-K1L2M3N4O5",
        imei: null,
        compraId: null,
        pedidoVentaId: "pedido-externo-demo",
        estado: "RESERVADO",
        bodegaId: "bod-001",
        ubicacionId: "UIO-01-B-01",
        fechaIngreso: "2026-11-12",
        fechaFinGarantia: null,
        costoAdquisicion: 880,
      },
      {
        id: "uni-004",
        productoId: "prod-002",
        numeroSerie: "SN-P6Q7R8S9T0",
        imei: null,
        compraId: null,
        pedidoVentaId: null,
        estado: "EN_TRANSITO",
        bodegaId: "bod-002",
        ubicacionId: null,
        fechaIngreso: null,
        fechaFinGarantia: null,
        costoAdquisicion: 880,
      },
      {
        id: "uni-005",
        productoId: "prod-003",
        numeroSerie: "SN-U1V2W3X4Y5",
        imei: "356938035644021",
        compraId: null,
        pedidoVentaId: null,
        estado: "DESPACHADO",
        bodegaId: "bod-002",
        ubicacionId: null,
        fechaIngreso: "2026-10-02",
        fechaFinGarantia: "2027-12-01",
        costoAdquisicion: 340,
      },
      {
        id: "uni-006",
        productoId: "prod-003",
        numeroSerie: "SN-Z6A7B8C9D0",
        imei: "356938035644039",
        compraId: null,
        pedidoVentaId: null,
        estado: "EN_RMA_CLIENTE",
        bodegaId: "bod-002",
        ubicacionId: "GYE-01-C-02",
        fechaIngreso: "2026-09-15",
        fechaFinGarantia: "2027-09-15",
        costoAdquisicion: 340,
      },
      {
        id: "uni-007",
        productoId: "prod-001",
        numeroSerie: "SN-E1F2G3H4I5",
        imei: "356938035644047",
        compraId: null,
        pedidoVentaId: null,
        estado: "EN_RMA_PROVEEDOR",
        bodegaId: "bod-001",
        ubicacionId: null,
        fechaIngreso: "2026-08-20",
        fechaFinGarantia: "2027-08-20",
        costoAdquisicion: 680,
      },
      {
        id: "uni-008",
        productoId: "prod-002",
        numeroSerie: "SN-J6K7L8M9N0",
        imei: null,
        compraId: null,
        pedidoVentaId: null,
        estado: "BAJA",
        bodegaId: "bod-001",
        ubicacionId: null,
        fechaIngreso: "2026-07-05",
        fechaFinGarantia: null,
        costoAdquisicion: 880,
      },
    ],
    stockAccesorios: [
      {
        id: "stock-acc-001",
        productoId: "prod-005",
        bodegaId: "bod-001",
        cantidadDisponible: 15,
        cantidadReservada: 2,
      },
      {
        id: "stock-acc-002",
        productoId: "prod-005",
        bodegaId: "bod-002",
        cantidadDisponible: 10,
        cantidadReservada: 0,
      },
      {
        id: "stock-acc-003",
        productoId: "prod-006",
        bodegaId: "bod-001",
        cantidadDisponible: 20,
        cantidadReservada: 0,
      },
      {
        id: "stock-acc-004",
        productoId: "prod-006",
        bodegaId: "bod-002",
        cantidadDisponible: 12,
        cantidadReservada: 0,
      },
    ],
    siguienteConsecutivoUnidad: 9,
    siguienteConsecutivoPedido: 4,
  };
}

const globalParaMock = globalThis as typeof globalThis & {
  __yavixAlmacenMock?: AlmacenMock;
};

export function obtenerAlmacenMock(): AlmacenMock {
  if (!globalParaMock.__yavixAlmacenMock) {
    globalParaMock.__yavixAlmacenMock = crearDatosIniciales();
  }

  return globalParaMock.__yavixAlmacenMock;
}

export function normalizarSerie(codigo: string): string {
  return codigo.trim().toUpperCase();
}
