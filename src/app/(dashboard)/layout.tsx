import { type ReactNode, Suspense } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { requirePageAuth } from "@/lib/auth-guard";

async function AuthenticatedDashboardContent({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePageAuth();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} />
      <main className="ml-64 min-w-0 flex-1 p-6 md:p-8">{children}</main>
    </div>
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
