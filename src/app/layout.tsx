import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "YAVIX-LOGIX | Motor Central de Existencias (Módulo 4)",
  description: "Gestión de bodegas, stock serializado, accesorios y trazabilidad",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc", color: "#0f172a" }}>
        {children}
      </body>
    </html>
  );
}