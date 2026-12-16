import { EstadoUnidad, Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeVerCostos } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import ReportesClient, { type ReporteDefinition, type ReporteFila } from "./reportes-client";

async function ReportesContent() {
  const user = await requirePageAuth([Rol.GERENTE]);
  const canViewCosts = puedeVerCostos(user.rol);
  const bodegaScopeId =
    user.rol === Rol.OPERADOR && user.bodegaId ? user.bodegaId : null;

  const [
    bodegas,
    productos,
    unidadesAgg,
    stockAccesorios,
    ordenesCompra,
    pedidosVenta,
    casosRMA,
    movsUnidad,
    movsAccesorio,
    logsSistema,
  ] = await Promise.all([
    prisma.bodega.findMany({
      where: bodegaScopeId ? { id: bodegaScopeId } : undefined,
      orderBy: { codigo: "asc" },
      select: { id: true, codigo: true, nombre: true },
    }),
    prisma.producto.findMany({
      orderBy: { sku: "asc" },
      select: {
        id: true,
        sku: true,
        nombre: true,
        marca: true,
        categoria: true,
        requiereSerie: true,
        stockMinimo: true,
        costoPromedio: canViewCosts,
      },
    }),
    prisma.unidadFisica.groupBy({
      by: ["productoId", "bodegaId", "estado"],
      where: bodegaScopeId ? { bodegaId: bodegaScopeId } : undefined,
      _count: { _all: true },
    }),
    prisma.stockAccesorio.findMany({
      where: bodegaScopeId ? { bodegaId: bodegaScopeId } : undefined,
      select: {
        productoId: true,
        bodegaId: true,
        cantidadDisponible: true,
        cantidadReservada: true,
        updatedAt: true,
      },
    }),
    prisma.ordenCompra.findMany({
      where: bodegaScopeId ? { bodegaDestinoId: bodegaScopeId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        codigo: true,
        estado: true,
        createdAt: true,
        proveedorId: true,
        bodegaDestinoId: true,
        proveedor: { select: { razonSocial: true } },
        bodegaDestino: { select: { codigo: true } },
        detalles: {
          select: {
            cantidadOrdenada: true,
            cantidadRecibida: true,
            costoUnitario: canViewCosts,
          },
        },
      },
    }),
    prisma.pedidoVenta.findMany({
      where: bodegaScopeId ? { bodegaId: bodegaScopeId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        codigo: true,
        estado: true,
        bodegaId: true,
        transportista: true,
        guiaEnvio: true,
        createdAt: true,
        fechaInicioPreparacion: true,
        fechaDespacho: true,
        bodega: { select: { codigo: true } },
        despachadoPor: { select: { nombre: true } },
        detalles: {
          select: {
            cantidad: true,
            precioUnitario: canViewCosts,
            producto: {
              select: { costoPromedio: canViewCosts },
            },
          },
        },
      },
    }),
    prisma.casoRMA.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        codigo: true,
        estado: true,
        garantiaClienteVigente: true,
        garantiaProveedorVigente: true,
        fechaEnvioProveedor: true,
        fechaCierre: true,
        fechaEntregaCliente: true,
        createdAt: true,
        proveedorId: true,
        proveedor: { select: { razonSocial: true } },
        unidadFisica: {
          select: {
            numeroSerie: true,
            producto: { select: { sku: true, marca: true } },
          },
        },
      },
    }),
    prisma.historialMovimiento.findMany({
      where: bodegaScopeId
        ? { unidadFisica: { bodegaId: bodegaScopeId } }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        accion: true,
        estadoNuevo: true,
        referencia: true,
        notas: true,
        createdAt: true,
        unidadFisica: {
          select: {
            numeroSerie: true,
            producto: { select: { sku: true } },
          },
        },
        usuario: { select: { nombre: true, rol: true } },
      },
    }),
    prisma.movimientoAccesorio.findMany({
      where: bodegaScopeId
        ? { stockAccesorio: { bodegaId: bodegaScopeId } }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        accion: true,
        cantidad: true,
        saldoResultante: true,
        referencia: true,
        notas: true,
        createdAt: true,
        stockAccesorio: {
          select: {
            producto: { select: { sku: true } },
          },
        },
        usuario: { select: { nombre: true, rol: true } },
      },
    }),
    prisma.logAuditoriaSistema.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        modulo: true,
        accion: true,
        entidad: true,
        entidadId: true,
        createdAt: true,
        usuario: { select: { nombre: true, rol: true } },
      },
    }),
  ]);

  // Construir R1: Inventario y Stock por Bodega
  const r1Datos: ReporteFila[] = [];
  const categoriasSet = new Set<string>();

  for (const prod of productos) {
    categoriasSet.add(prod.categoria);
    for (const bod of bodegas) {
      let disp = 0;
      let res = 0;
      let trans = 0;

      if (prod.requiereSerie) {
        for (const agg of unidadesAgg) {
          if (agg.productoId === prod.id && agg.bodegaId === bod.id) {
            if (agg.estado === EstadoUnidad.DISPONIBLE) disp += agg._count._all;
            else if (agg.estado === EstadoUnidad.RESERVADO) res += agg._count._all;
            else if (agg.estado === EstadoUnidad.EN_TRANSITO) trans += agg._count._all;
          }
        }
      } else {
        const st = stockAccesorios.find(
          (s) => s.productoId === prod.id && s.bodegaId === bod.id
        );
        disp = st?.cantidadDisponible ?? 0;
        res = st?.cantidadReservada ?? 0;
      }

      if (disp === 0 && res === 0 && trans === 0) continue;

      const bajoMinimo = disp <= prod.stockMinimo;
      const costoUnit = canViewCosts && prod.costoPromedio ? Number(prod.costoPromedio) : 0;
      const valorTotal = (disp + res + trans) * costoUnit;

      r1Datos.push({
        sku: prod.sku,
        nombre: prod.nombre,
        marca: prod.marca,
        tipo: prod.requiereSerie ? "Serializado" : "Accesorio",
        categoria: prod.categoria,
        bodega: bod.codigo,
        bodegaId: bod.id,
        stockDisponible: disp,
        stockReservado: res,
        stockEnTransito: trans,
        stockMinimo: prod.stockMinimo,
        estadoAlerta: bajoMinimo ? "Stock bajo" : "Normal",
        soloBajoMinimo: String(bajoMinimo),
        ...(canViewCosts
          ? {
              costoUnitarioRef: `$${costoUnit.toFixed(2)}`,
              valorTotal: `$${valorTotal.toFixed(2)}`,
            }
          : {}),
        _fecha: new Date().toISOString().slice(0, 10),
      });
    }
  }

  // Construir R2: Compras y Recepciones
  const r2Datos = ordenesCompra.map((oc) => {
    const ordenadas = oc.detalles.reduce((s, d) => s + d.cantidadOrdenada, 0);
    const recibidas = oc.detalles.reduce((s, d) => s + d.cantidadRecibida, 0);
    const pct = ordenadas > 0 ? Math.round((recibidas / ordenadas) * 100) : 0;
    const montoOrd = canViewCosts
      ? oc.detalles.reduce(
          (s, d) => s + d.cantidadOrdenada * Number(d.costoUnitario ?? 0),
          0
        )
      : 0;
    const montoRec = canViewCosts
      ? oc.detalles.reduce(
          (s, d) => s + d.cantidadRecibida * Number(d.costoUnitario ?? 0),
          0
        )
      : 0;

    return {
      codigoOC: oc.codigo,
      fechaCreacion: oc.createdAt.toISOString().slice(0, 10),
      proveedor: oc.proveedor.razonSocial,
      proveedorId: oc.proveedorId,
      bodegaDestino: oc.bodegaDestino.codigo,
      bodegaDestinoId: oc.bodegaDestinoId,
      estado: oc.estado,
      unidadesOrdenadas: ordenadas,
      unidadesRecibidas: recibidas,
      porcentajeCumplimiento: `${pct}%`,
      ...(canViewCosts
        ? {
            montoTotalOrdenado: `$${montoOrd.toFixed(2)}`,
            montoRecibido: `$${montoRec.toFixed(2)}`,
          }
        : {}),
      _fecha: oc.createdAt.toISOString().slice(0, 10),
    };
  });

  // Construir R3: Despachos, Ventas y SLA
  const r3Datos = pedidosVenta.map((ped) => {
    const totalUnidades = ped.detalles.reduce((s, d) => s + d.cantidad, 0);
    const prepMin =
      ped.fechaInicioPreparacion && ped.fechaDespacho
        ? Math.max(
            0,
            Math.round(
              (ped.fechaDespacho.getTime() -
                ped.fechaInicioPreparacion.getTime()) /
                60000
            )
          )
        : "—";
    const totalHoras = ped.fechaDespacho
      ? (
          (ped.fechaDespacho.getTime() - ped.createdAt.getTime()) /
          3600000
        ).toFixed(1)
      : "—";
    const montoVenta = canViewCosts
      ? ped.detalles.reduce(
          (s, d) => s + d.cantidad * Number(d.precioUnitario ?? 0),
          0
        )
      : 0;
    const costoMerc = canViewCosts
      ? ped.detalles.reduce(
          (s, d) => s + d.cantidad * Number(d.producto.costoPromedio ?? 0),
          0
        )
      : 0;

    return {
      codigoPedido: ped.codigo,
      estado: ped.estado,
      fechaCreacion: ped.createdAt.toISOString().slice(0, 10),
      fechaInicioPreparacion: ped.fechaInicioPreparacion
        ? ped.fechaInicioPreparacion.toISOString().slice(0, 10)
        : "—",
      fechaDespacho: ped.fechaDespacho
        ? ped.fechaDespacho.toISOString().slice(0, 10)
        : "—",
      tiempoPreparacionMinutos: prepMin,
      tiempoTotalHoras: totalHoras,
      bodega: ped.bodega.codigo,
      bodegaId: ped.bodegaId,
      operadorResponsable: ped.despachadoPor?.nombre ?? "—",
      transportista: ped.transportista ?? "—",
      guiaEnvio: ped.guiaEnvio ?? "—",
      totalUnidades,
      ...(canViewCosts
        ? {
            montoVenta: `$${montoVenta.toFixed(2)}`,
            costoMercaderia: `$${costoMerc.toFixed(2)}`,
            margenBruto: `$${(montoVenta - costoMerc).toFixed(2)}`,
          }
        : {}),
      _fecha: ped.createdAt.toISOString().slice(0, 10),
    };
  });

  // Construir R4: Garantías y Casos RMA
  const nowMs = Date.now();
  const r4Datos = casosRMA.map((c) => {
    const endMs = c.fechaCierre ? c.fechaCierre.getTime() : nowMs;
    const dias = Math.max(
      0,
      Math.round((endMs - c.createdAt.getTime()) / (24 * 3600 * 1000))
    );
    return {
      codigoRMA: c.codigo,
      numeroSerie: c.unidadFisica.numeroSerie,
      sku: c.unidadFisica.producto.sku,
      marca: c.unidadFisica.producto.marca,
      proveedor: c.proveedor.razonSocial,
      proveedorId: c.proveedorId,
      estado: c.estado,
      garantiaClienteVigente: c.garantiaClienteVigente ? "Sí" : "No",
      garantiaProveedorVigente: c.garantiaProveedorVigente ? "Sí" : "No",
      fechaIngreso: c.createdAt.toISOString().slice(0, 10),
      fechaEnvioProveedor: c.fechaEnvioProveedor
        ? c.fechaEnvioProveedor.toISOString().slice(0, 10)
        : "—",
      fechaCierre: c.fechaCierre
        ? c.fechaCierre.toISOString().slice(0, 10)
        : "—",
      fechaEntregaCliente: c.fechaEntregaCliente
        ? c.fechaEntregaCliente.toISOString().slice(0, 10)
        : "—",
      diasEnProceso: dias,
      _fecha: c.createdAt.toISOString().slice(0, 10),
    };
  });

  // Construir R5: Auditoría y Kardex
  const r5Datos = [
    ...movsUnidad.map((m) => ({
      fecha: m.createdAt.toISOString().slice(0, 10),
      numeroSerie: m.unidadFisica.numeroSerie,
      sku: m.unidadFisica.producto.sku,
      usuario: `${m.usuario.nombre} (${m.usuario.rol})`,
      accion: m.accion,
      tipoLog: "Seriales",
      detalle: m.notas ?? m.referencia ?? m.estadoNuevo,
      _ts: m.createdAt.getTime(),
      _fecha: m.createdAt.toISOString().slice(0, 10),
    })),
    ...movsAccesorio.map((m) => ({
      fecha: m.createdAt.toISOString().slice(0, 10),
      numeroSerie: "—",
      sku: m.stockAccesorio.producto.sku,
      usuario: `${m.usuario.nombre} (${m.usuario.rol})`,
      accion: m.accion,
      tipoLog: "Accesorios",
      detalle: `${m.cantidad >= 0 ? `+${m.cantidad}` : m.cantidad} (saldo ${m.saldoResultante})${m.notas ? ` · ${m.notas}` : ""}`,
      _ts: m.createdAt.getTime(),
      _fecha: m.createdAt.toISOString().slice(0, 10),
    })),
    ...logsSistema.map((l) => ({
      fecha: l.createdAt.toISOString().slice(0, 10),
      numeroSerie: "—",
      sku: l.entidad ?? l.modulo,
      usuario: `${l.usuario.nombre} (${l.usuario.rol})`,
      accion: l.accion,
      tipoLog: "Sistema",
      detalle: `${l.modulo}${l.entidadId ? ` · ${l.entidadId}` : ""}`,
      _ts: l.createdAt.getTime(),
      _fecha: l.createdAt.toISOString().slice(0, 10),
    })),
  ]
    .sort((a, b) => b._ts - a._ts)
    .slice(0, 200)
    .map(({ _ts: _omit, ...rest }) => {
      void _omit;
      return rest;
    });

  const bodegaOptions = bodegas.map((b) => ({
    valor: b.id,
    etiqueta: b.codigo,
  }));

  const reportes: ReporteDefinition[] = [
    {
      id: "R1",
      titulo: "Inventario Valorizado y Stock por Bodega",
      descripcion:
        "Existencias serializadas y de accesorios por bodega desde PostgreSQL.",
      columnas: [
        { clave: "sku", titulo: "SKU", codigo: true },
        { clave: "nombre", titulo: "Producto" },
        { clave: "marca", titulo: "Marca" },
        { clave: "tipo", titulo: "Tipo" },
        { clave: "bodega", titulo: "Bodega", codigo: true },
        { clave: "stockDisponible", titulo: "Disponible", derecha: true },
        { clave: "stockReservado", titulo: "Reservado", derecha: true },
        { clave: "stockEnTransito", titulo: "En tránsito", derecha: true },
        { clave: "stockMinimo", titulo: "Stock mínimo", derecha: true },
        { clave: "estadoAlerta", titulo: "Alerta" },
        ...(canViewCosts
          ? [
              {
                clave: "costoUnitarioRef",
                titulo: "Costo unitario",
                derecha: true,
                codigo: true,
              },
              {
                clave: "valorTotal",
                titulo: "Valor total",
                derecha: true,
                codigo: true,
              },
            ]
          : []),
      ],
      filtros: [
        { clave: "bodegaId", etiqueta: "Bodega", opciones: bodegaOptions },
        {
          clave: "categoria",
          etiqueta: "Categoría",
          opciones: Array.from(categoriasSet).map((c) => ({
            valor: c,
            etiqueta: c,
          })),
        },
        {
          clave: "soloBajoMinimo",
          etiqueta: "Solo bajo mínimo",
          opciones: [
            { valor: "true", etiqueta: "Sí" },
            { valor: "false", etiqueta: "No" },
          ],
        },
      ],
      datos: r1Datos,
    },
    {
      id: "R2",
      titulo: "Compras, Recepciones y Cumplimiento",
      descripcion:
        "Seguimiento de órdenes de compra y porcentaje de recepción.",
      mostrarFechas: true,
      columnas: [
        { clave: "codigoOC", titulo: "Código OC", codigo: true },
        { clave: "fechaCreacion", titulo: "Fecha", codigo: true },
        { clave: "proveedor", titulo: "Proveedor" },
        { clave: "bodegaDestino", titulo: "Bodega", codigo: true },
        { clave: "estado", titulo: "Estado" },
        { clave: "unidadesOrdenadas", titulo: "Ordenadas", derecha: true },
        { clave: "unidadesRecibidas", titulo: "Recibidas", derecha: true },
        {
          clave: "porcentajeCumplimiento",
          titulo: "Cumplimiento",
          derecha: true,
          codigo: true,
        },
        ...(canViewCosts
          ? [
              {
                clave: "montoTotalOrdenado",
                titulo: "Monto ordenado",
                derecha: true,
                codigo: true,
              },
              {
                clave: "montoRecibido",
                titulo: "Monto recibido",
                derecha: true,
                codigo: true,
              },
            ]
          : []),
      ],
      filtros: [
        {
          clave: "bodegaDestinoId",
          etiqueta: "Bodega",
          opciones: bodegaOptions,
        },
        {
          clave: "estado",
          etiqueta: "Estado",
          opciones: [
            "BORRADOR",
            "APROBADA",
            "PARCIAL",
            "COMPLETADA",
            "CERRADA_PARCIAL",
            "CANCELADA",
          ].map((e) => ({ valor: e, etiqueta: e })),
        },
      ],
      datos: r2Datos,
    },
    {
      id: "R3",
      titulo: "Pedidos, Despachos y SLA de Preparación",
      descripcion:
        "Tiempos de preparación en bodega, guías de envío y márgenes.",
      mostrarFechas: true,
      columnas: [
        { clave: "codigoPedido", titulo: "Pedido", codigo: true },
        { clave: "estado", titulo: "Estado" },
        { clave: "fechaCreacion", titulo: "Creación", codigo: true },
        { clave: "fechaDespacho", titulo: "Despacho", codigo: true },
        {
          clave: "tiempoPreparacionMinutos",
          titulo: "Prep. (min)",
          derecha: true,
        },
        { clave: "tiempoTotalHoras", titulo: "Total (h)", derecha: true },
        { clave: "bodega", titulo: "Bodega", codigo: true },
        { clave: "operadorResponsable", titulo: "Despachado por" },
        { clave: "transportista", titulo: "Transportista" },
        { clave: "guiaEnvio", titulo: "Guía", codigo: true },
        { clave: "totalUnidades", titulo: "Unidades", derecha: true },
        ...(canViewCosts
          ? [
              {
                clave: "montoVenta",
                titulo: "Venta",
                derecha: true,
                codigo: true,
              },
              {
                clave: "costoMercaderia",
                titulo: "Costo",
                derecha: true,
                codigo: true,
              },
              {
                clave: "margenBruto",
                titulo: "Margen",
                derecha: true,
                codigo: true,
              },
            ]
          : []),
      ],
      filtros: [
        { clave: "bodegaId", etiqueta: "Bodega", opciones: bodegaOptions },
        {
          clave: "estado",
          etiqueta: "Estado",
          opciones: [
            "PENDIENTE_DESPACHO",
            "EN_PREPARACION",
            "DESPACHADO",
            "CANCELADO",
          ].map((e) => ({ valor: e, etiqueta: e })),
        },
      ],
      datos: r3Datos,
    },
    {
      id: "R4",
      titulo: "Garantías y Casos RMA",
      descripcion:
        "Historial de casos RMA, vigencias de garantía y días en proceso.",
      mostrarFechas: true,
      columnas: [
        { clave: "codigoRMA", titulo: "Código RMA", codigo: true },
        { clave: "numeroSerie", titulo: "Serie", codigo: true },
        { clave: "sku", titulo: "SKU", codigo: true },
        { clave: "marca", titulo: "Marca" },
        { clave: "proveedor", titulo: "Proveedor" },
        { clave: "estado", titulo: "Estado" },
        { clave: "garantiaClienteVigente", titulo: "Gar. Cliente" },
        { clave: "garantiaProveedorVigente", titulo: "Gar. Proveedor" },
        { clave: "fechaIngreso", titulo: "Ingreso", codigo: true },
        { clave: "fechaCierre", titulo: "Cierre", codigo: true },
        { clave: "diasEnProceso", titulo: "Días", derecha: true },
      ],
      filtros: [
        {
          clave: "estado",
          etiqueta: "Estado RMA",
          opciones: [
            "RECIBIDO_CLIENTE",
            "EN_DIAGNOSTICO",
            "ENVIADO_PROVEEDOR",
            "RESUELTO_REEMPLAZO",
            "RESUELTO_NOTA_CREDITO",
            "RECHAZADO",
          ].map((e) => ({ valor: e, etiqueta: e })),
        },
      ],
      datos: r4Datos,
    },
    {
      id: "R5",
      titulo: "Auditoría de Movimientos y Kardex",
      descripcion:
        "Consolidado de HistorialMovimiento, MovimientoAccesorio y LogAuditoriaSistema.",
      mostrarFechas: true,
      columnas: [
        { clave: "fecha", titulo: "Fecha", codigo: true },
        { clave: "numeroSerie", titulo: "Serie", codigo: true },
        { clave: "sku", titulo: "SKU / Entidad", codigo: true },
        { clave: "usuario", titulo: "Usuario" },
        { clave: "accion", titulo: "Acción", codigo: true },
        { clave: "tipoLog", titulo: "Origen" },
        { clave: "detalle", titulo: "Detalle" },
      ],
      filtros: [
        {
          clave: "tipoLog",
          etiqueta: "Origen",
          opciones: [
            { valor: "Seriales", etiqueta: "Seriales" },
            { valor: "Accesorios", etiqueta: "Accesorios" },
            { valor: "Sistema", etiqueta: "Sistema" },
          ],
        },
      ],
      datos: r5Datos,
    },
  ];

  return <ReportesClient reportes={reportes} canViewCosts={canViewCosts} />;
}

export default function ReportesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando centro de reportes gerenciales...
        </div>
      }
    >
      <ReportesContent />
    </Suspense>
  );
}
