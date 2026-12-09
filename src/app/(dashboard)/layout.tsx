import { type ReactNode, Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requirePageAuth } from "@/lib/auth-guard";
import { getAuthorizedNavItems } from "@/lib/navigation";

async function AuthenticatedDashboardContent({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePageAuth();
  const navItems = getAuthorizedNavItems(user.rol);

  return (
    <DashboardShell user={user} navItems={navItems}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Validando sesión...
        </div>
      }
    >
      <AuthenticatedDashboardContent>{children}</AuthenticatedDashboardContent>
    </Suspense>
  );
}
