import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { RolProvider } from "@/lib/rol-context";
import { obtenerRolActual } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Sesión simulada: el rol viene de la cookie. Sin rol válido, vuelve al login.
  const rol = await obtenerRolActual();

  if (rol === null) {
    redirect("/login");
  }

  return (
    <RolProvider rol={rol}>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar rol={rol} />
        <main className="ml-64 min-w-0 flex-1 p-6 md:p-8">{children}</main>
      </div>
    </RolProvider>
  );
}