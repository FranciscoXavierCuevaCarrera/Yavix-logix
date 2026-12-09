import { AlertTriangle, Boxes, ShieldCheck } from "lucide-react";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

interface LoginPageProps {
  searchParams: Promise<{
    reason?: string;
    error?: string;
  }>;
}

const REASON_MESSAGES: Record<string, string> = {
  expired:
    "Tu sesión expiró tras 8 horas de inactividad. Ingresa nuevamente para continuar.",
  inactive:
    "Tu usuario ha sido desactivado. Contacta al administrador del sistema.",
  no_warehouse:
    "Tu cuenta de OPERADOR no tiene una bodega asignada. Contacta al administrador.",
};

async function LoginBanner({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; error?: string }>;
}) {
  const params = await searchParams;
  const reasonMessage = params.reason
    ? REASON_MESSAGES[params.reason]
    : undefined;
  const authErrorMessage =
    params.error === "CredentialsSignin"
      ? "Credenciales inválidas o usuario inactivo."
      : undefined;

  const message = reasonMessage ?? authErrorMessage;
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
      <span>{message}</span>
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Boxes className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Yavix-Logix
            </h1>
            <p className="text-xs text-slate-500">
              Control de Inventario Serializado y Garantías
            </p>
          </div>
        </div>

        <Suspense fallback={null}>
          <LoginBanner searchParams={searchParams} />
        </Suspense>

        <LoginForm />

        <div className="mt-6 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
          <ShieldCheck className="size-4 shrink-0 text-emerald-700" />
          <span>
            Sesión protegida con verificación activa de rol y bodega en servidor.
          </span>
        </div>
      </div>
    </div>
  );
}
