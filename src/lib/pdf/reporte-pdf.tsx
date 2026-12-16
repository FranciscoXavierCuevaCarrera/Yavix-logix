import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  ReporteColumna,
  ReporteFila,
  ReporteId,
} from "@/lib/reportes-shared";

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 8,
    fontFamily: "Helvetica",
    color: "#0F172A",
  },
  header: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#0F172A",
    paddingBottom: 8,
    marginBottom: 10,
  },
  brand: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#4F46E5",
    letterSpacing: 1,
    marginBottom: 2,
  },
  title: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginBottom: 3,
  },
  meta: {
    fontSize: 7.5,
    color: "#475569",
  },
  table: {
    width: "100%",
    borderWidth: 0.75,
    borderColor: "#CBD5E1",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    color: "#FFFFFF",
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
  },
  tableRowAlt: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  cell: {
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  cellMono: {
    fontFamily: "Courier",
  },
  cellRight: {
    textAlign: "right",
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 24,
    right: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: "#64748B",
  },
});

export interface ReportePdfProps {
  reporteId: ReporteId;
  titulo: string;
  descripcion: string;
  columnas: ReporteColumna[];
  filas: ReporteFila[];
  generadoPor: string;
  fechaGeneracion: string;
  resumenFiltros: string;
}

export function ReportePdfDocument({
  reporteId,
  titulo,
  descripcion,
  columnas,
  filas,
  generadoPor,
  fechaGeneracion,
  resumenFiltros,
}: ReportePdfProps) {
  return (
    <Document title={`Yavix-Logix ${reporteId} - ${titulo}`}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>YAVIX-LOGIX · REPORTE GERENCIAL</Text>
          <Text style={styles.title}>
            {reporteId} — {titulo}
          </Text>
          <Text style={styles.meta}>{descripcion}</Text>
          <Text style={styles.meta}>
            Generado por: {generadoPor} | Fecha: {fechaGeneracion} | Filtros:{" "}
            {resumenFiltros} | Registros: {filas.length}
          </Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader} fixed>
            {columnas.map((col) => (
              <Text
                key={col.clave}
                style={[
                  styles.cell,
                  col.derecha ? styles.cellRight : {},
                ]}
              >
                {col.titulo}
              </Text>
            ))}
          </View>

          {filas.length === 0 ? (
            <View style={styles.tableRow}>
              <Text style={styles.cell}>
                Sin registros para los filtros aplicados.
              </Text>
            </View>
          ) : (
            filas.map((fila, idx) => (
              <View
                key={idx}
                wrap={false}
                style={idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow}
              >
                {columnas.map((col) => (
                  <Text
                    key={col.clave}
                    style={[
                      styles.cell,
                      col.codigo ? styles.cellMono : {},
                      col.derecha ? styles.cellRight : {},
                    ]}
                  >
                    {String(fila[col.clave] ?? "—")}
                  </Text>
                ))}
              </View>
            ))
          )}
        </View>

        <View style={styles.footer} fixed>
          <Text>Yavix-Logix · Documento confidencial de uso gerencial</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderReportePdfBuffer(
  props: ReportePdfProps
): Promise<Buffer> {
  return renderToBuffer(<ReportePdfDocument {...props} />);
}
