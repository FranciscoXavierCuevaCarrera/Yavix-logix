"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface BodegaItem {
  id: string;
  codigo: string;
  nombre: string;
  direccion: string | null;
  activa: boolean;
  ubicaciones: { id: string; codigo: string; descripcion: string | null }[];
  _count: { unidades: number; stocks: number };
}

interface UnidadItem {
  id: string;
  serial: string;
  imei: string | null;
  estado: string;
  producto: { sku: string; nombre: string };
  bodega: { codigo: string; nombre: string };
  ubicacion: { codigo: string } | null;
}

interface AccesorioItem {
  id: string;
  cantidadDisponible: number;
  cantidadReservada: number;
  producto: { id: string; sku: string; nombre: string };
  bodega: { id: string; codigo: string; nombre: string };
  ubicacion: { codigo: string } | null;
}

interface AlertaItem {
  productoId: string;
  sku: string;
  nombre: string;
  stockMinimo: number;
  disponible: number;
  deficit: number;
}

interface Props {
  bodegas: BodegaItem[];
  unidades: UnidadItem[];
  accesorios: AccesorioItem[];
  alertas: AlertaItem[];
  productos: { id: string; sku: string; nombre: string; esSerializado: boolean }[];
  usuarioDefaultId: string;
}

export default function InventarioDashboard({
  bodegas,
  unidades,
  accesorios,
  alertas,
  productos,
  usuarioDefaultId,
}: Props) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "err"; texto: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  // Nueva bodega
  const [codBodega, setCodBodega] = useState("");
  const [nomBodega, setNomBodega] = useState("");
  const [dirBodega, setDirBodega] = useState("");

  // Ingreso unidad serializada
  const [serial, setSerial] = useState("");
  const [imei, setImei] = useState("");
  const [costo, setCosto] = useState("100");
  const [prodSelId, setProdSelId] = useState(productos.find((p) => p.esSerializado)?.id ?? "");
  const [bodSelId, setBodSelId] = useState(bodegas[0]?.id ?? "");

  // Trazabilidad
  const [busquedaSerial, setBusquedaSerial] = useState("");
  const [trazabilidad, setTrazabilidad] = useState<any>(null);

  async function crearBodegaHandler(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setMensaje(null);
    try {
      const res = await fetch("/api/bodegas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: codBodega, nombre: nomBodega, direccion: dirBodega || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al crear bodega");
      setCodBodega("");
      setNomBodega("");
      setDirBodega("");
      setMensaje({ tipo: "ok", texto: `Bodega ${json.bodega.codigo} creada correctamente.` });
      router.refresh();
    } catch (err) {
      setMensaje({ tipo: "err", texto: (err as Error).message });
    } finally {
      setCargando(false);
    }
  }

  async function ingresarUnidadHandler(e: React.FormEvent) {
    e.preventDefault();
    if (!usuarioDefaultId) {
      setMensaje({ tipo: "err", texto: "No existe un usuario registrado en la base." });
      return;
    }
    setCargando(true);
    setMensaje(null);
    try {
      const res = await fetch("/api/inventario/movimientos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "INGRESAR_UNIDAD",
          serial,
          imei: imei || undefined,
          costoUnitario: Number(costo),
          productoId: prodSelId,
          bodegaId: bodSelId,
          usuarioId: usuarioDefaultId,
          referenciaTipo: "INGRESO_WEB",
          observacion: "Ingreso desde panel Módulo 4",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al ingresar unidad");
      setSerial("");
      setImei("");
      setMensaje({ tipo: "ok", texto: `Unidad ${json.data.serial} ingresada como DISPONIBLE.` });
      router.refresh();
    } catch (err) {
      setMensaje({ tipo: "err", texto: (err as Error).message });
    } finally {
      setCargando(false);
    }
  }

  async function ejecutarAccionUnidad(unidadId: string, accion: string) {
    setCargando(true);
    setMensaje(null);
    try {
      const payload: Record<string, unknown> = {
        accion,
        unidadId,
        usuarioId: usuarioDefaultId,
      };
      if (accion === "BAJA_UNIDAD") {
        payload.motivo = "Baja técnica registrada desde panel de inventario";
      }
      if (accion === "TRASLADAR_UNIDAD") {
        const destino = bodegas.find((b) => b.id !== bodSelId) ?? bodegas[1] ?? bodegas[0];
        if (!destino) throw new Error("Se requieren al menos 2 bodegas para trasladar");
        payload.bodegaDestinoId = destino.id;
        payload.observacion = `Traslado rápido a ${destino.codigo}`;
      }
      const res = await fetch("/api/inventario/movimientos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error en la operación");
      setMensaje({ tipo: "ok", texto: `Operación ${accion} aplicada con éxito.` });
      router.refresh();
    } catch (err) {
      setMensaje({ tipo: "err", texto: (err as Error).message });
    } finally {
      setCargando(false);
    }
  }

  async function buscarTrazabilidadHandler(e: React.FormEvent) {
    e.preventDefault();
    if (!busquedaSerial.trim()) return;
    setCargando(true);
    setMensaje(null);
    try {
      const res = await fetch(`/api/inventario/trazabilidad?serial=${encodeURIComponent(busquedaSerial.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No encontrado");
      setTrazabilidad(json.unidad);
    } catch (err) {
      setTrazabilidad(null);
      setMensaje({ tipo: "err", texto: (err as Error).message });
    } finally {
      setCargando(false);
    }
  }

  const cardStyle: React.CSSProperties = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 16,
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  };

  const inputStyle: React.CSSProperties = {
    padding: "8px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    fontSize: 14,
    width: "100%",
    boxSizing: "border-box",
  };

  const btnStyle: React.CSSProperties = {
    padding: "8px 14px",
    background: "#0f172a",
    color: "#ffffff",
    border: "none",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <main style={{ maxWidth: 1220, margin: "0 auto", padding: "24px 16px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>YAVIX-LOGIX · Motor Central de Existencias</h1>
          <p style={{ margin: "4px 0 0", color: "#475569", fontSize: 14 }}>
            Módulo 4: Bodegas, unidades serializadas (IMEI/SN), accesorios, RMA y trazabilidad
          </p>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 13 }}>
          <span style={{ ...cardStyle, padding: "8px 12px" }}>Bodegas: <strong>{bodegas.length}</strong></span>
          <span style={{ ...cardStyle, padding: "8px 12px" }}>Unidades: <strong>{unidades.length}</strong></span>
          <span style={{ ...cardStyle, padding: "8px 12px", borderColor: alertas.length ? "#f59e0b" : "#e2e8f0" }}>
            Alertas stock bajo: <strong>{alertas.length}</strong>
          </span>
        </div>
      </header>

      {mensaje && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            marginBottom: 16,
            background: mensaje.tipo === "ok" ? "#dcfce7" : "#fee2e2",
            color: mensaje.tipo === "ok" ? "#166534" : "#991b1b",
            fontSize: 14,
          }}
        >
          {mensaje.texto}
        </div>
      )}

      {alertas.length > 0 && (
        <section style={{ ...cardStyle, marginBottom: 16, borderLeft: "4px solid #f59e0b" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 15 }}>Alertas de Stock Mínimo</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {alertas.map((a) => (
              <span key={a.productoId} style={{ background: "#fef3c7", color: "#92400e", padding: "4px 10px", borderRadius: 6, fontSize: 13 }}>
                <strong>{a.sku}</strong> ({a.nombre}): {a.disponible} disp. / mín. {a.stockMinimo}
              </span>
            ))}
          </div>
        </section>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 20 }}>
        {/* Crear Bodega */}
        <section style={cardStyle}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>1. Registrar Bodega</h2>
          <form onSubmit={crearBodegaHandler} style={{ display: "grid", gap: 8 }}>
            <input style={inputStyle} placeholder="Código (ej. BOD-CUE)" value={codBodega} onChange={(e) => setCodBodega(e.target.value)} required />
            <input style={inputStyle} placeholder="Nombre de bodega" value={nomBodega} onChange={(e) => setNomBodega(e.target.value)} required />
            <input style={inputStyle} placeholder="Dirección (opcional)" value={dirBodega} onChange={(e) => setDirBodega(e.target.value)} />
            <button type="submit" style={btnStyle} disabled={cargando}>Crear Bodega</button>
          </form>
        </section>

        {/* Ingresar Unidad */}
        <section style={cardStyle}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>2. Ingresar Unidad Serializada</h2>
          <form onSubmit={ingresarUnidadHandler} style={{ display: "grid", gap: 8 }}>
            <select style={inputStyle} value={prodSelId} onChange={(e) => setProdSelId(e.target.value)} required>
              <option value="">Selecciona producto serializado</option>
              {productos.filter((p) => p.esSerializado).map((p) => (
                <option key={p.id} value={p.id}>{p.sku} - {p.nombre}</option>
              ))}
            </select>
            <select style={inputStyle} value={bodSelId} onChange={(e) => setBodSelId(e.target.value)} required>
              <option value="">Selecciona bodega destino</option>
              {bodegas.map((b) => (
                <option key={b.id} value={b.id}>{b.codigo} - {b.nombre}</option>
              ))}
            </select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input style={inputStyle} placeholder="Serial (SN-...)" value={serial} onChange={(e) => setSerial(e.target.value)} required />
              <input style={inputStyle} placeholder="IMEI (opcional)" value={imei} onChange={(e) => setImei(e.target.value)} />
            </div>
            <input style={inputStyle} type="number" step="0.01" placeholder="Costo unitario" value={costo} onChange={(e) => setCosto(e.target.value)} required />
            <button type="submit" style={btnStyle} disabled={cargando}>Registrar Ingreso</button>
          </form>
        </section>

        {/* Trazabilidad */}
        <section style={cardStyle}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>3. Auditoría por Número de Serie</h2>
          <form onSubmit={buscarTrazabilidadHandler} style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input style={inputStyle} placeholder="Ej. SN-YVX-702698" value={busquedaSerial} onChange={(e) => setBusquedaSerial(e.target.value)} />
            <button type="submit" style={btnStyle} disabled={cargando}>Buscar</button>
          </form>
          {trazabilidad ? (
            <div style={{ fontSize: 13 }}>
              <div><strong>{trazabilidad.serial}</strong> · Estado: <strong>{trazabilidad.estado}</strong></div>
              <div style={{ color: "#475569", marginBottom: 6 }}>Bodega actual: {trazabilidad.bodega?.nombre}</div>
              <ul style={{ margin: 0, paddingLeft: 18, maxHeight: 130, overflowY: "auto" }}>
                {trazabilidad.historial.map((h: any) => (
                  <li key={h.id}>
                    <strong>{h.tipo}</strong> ({h.estadoAnterior ?? "-"} → {h.estadoNuevo ?? "-"})
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>Ingresa un serial para ver su historial completo de movimientos.</p>
          )}
        </section>
      </div>

      {/* Tabla de Unidades */}
      <section style={{ ...cardStyle, marginBottom: 16, overflowX: "auto" }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>Unidades Físicas Serializadas</h2>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 8 }}>Serial / IMEI</th>
              <th style={{ padding: 8 }}>Producto</th>
              <th style={{ padding: 8 }}>Bodega</th>
              <th style={{ padding: 8 }}>Estado</th>
              <th style={{ padding: 8 }}>Acciones rápidas</th>
            </tr>
          </thead>
          <tbody>
            {unidades.map((u) => (
              <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>
                  <strong>{u.serial}</strong>
                  {u.imei && <div style={{ fontSize: 11, color: "#64748b" }}>IMEI: {u.imei}</div>}
                </td>
                <td style={{ padding: 8 }}>{u.producto.nombre}</td>
                <td style={{ padding: 8 }}>{u.bodega.codigo} {u.ubicacion ? `(${u.ubicacion.codigo})` : ""}</td>
                <td style={{ padding: 8 }}><strong>{u.estado}</strong></td>
                <td style={{ padding: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {u.estado === "DISPONIBLE" && (
                    <>
                      <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "RESERVAR_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#2563eb" }}>Reservar</button>
                      <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "TRASLADAR_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#0d9488" }}>Trasladar</button>
                      <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "DESPACHAR_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#16a34a" }}>Despachar</button>
                    </>
                  )}
                  {u.estado === "RESERVADA" && (
                    <>
                      <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "LIBERAR_RESERVA_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#64748b" }}>Liberar</button>
                      <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "DESPACHAR_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#16a34a" }}>Despachar</button>
                    </>
                  )}
                  {u.estado === "DESPACHADA" && (
                    <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "ENVIAR_RMA")} style={{ ...btnStyle, padding: "4px 8px", background: "#d97706" }}>Enviar RMA</button>
                  )}
                  {u.estado === "EN_RMA" && (
                    <button type="button" onClick={() => ejecutarAccionUnidad(u.id, "BAJA_UNIDAD")} style={{ ...btnStyle, padding: "4px 8px", background: "#dc2626" }}>Dar de Baja</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Tabla de Accesorios */}
      <section style={{ ...cardStyle, overflowX: "auto" }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>Stock de Accesorios (No Serializados)</h2>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 8 }}>SKU</th>
              <th style={{ padding: 8 }}>Producto</th>
              <th style={{ padding: 8 }}>Bodega</th>
              <th style={{ padding: 8 }}>Disponible</th>
              <th style={{ padding: 8 }}>Reservado</th>
            </tr>
          </thead>
          <tbody>
            {accesorios.map((a) => (
              <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>{a.producto.sku}</td>
                <td style={{ padding: 8 }}>{a.producto.nombre}</td>
                <td style={{ padding: 8 }}>{a.bodega.nombre}</td>
                <td style={{ padding: 8 }}><strong>{a.cantidadDisponible}</strong></td>
                <td style={{ padding: 8 }}>{a.cantidadReservada}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}