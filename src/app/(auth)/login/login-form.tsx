"use client";

import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { useActionState } from "react";
import { type LoginFormState, loginAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: LoginFormState = {
  error: null,
};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-800"
        >
          Correo corporativo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="usuario@yavix.local"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-800"
        >
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
        />
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-10 w-full gap-2 bg-slate-900 text-white hover:bg-slate-800"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Verificando credenciales...
          </>
        ) : (
          <>
            <LogIn className="size-4" />
            Iniciar sesión
          </>
        )}
      </Button>
    </form>
  );
}
