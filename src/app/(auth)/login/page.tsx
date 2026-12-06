"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaLogin, type DatosLogin } from "./schema";

const PASOS: string[] = ["Recepción", "Inventario", "Pedido", "Despacho"];

function LogoYavix({ tamano }: { tamano: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 56 56"
      role="img"
      aria-label="Logo de Yavix-Logix"
    >
      <rect width="56" height="56" rx="14" fill="#378ADD" />
      <path
        d="M14 13 L28 30 L42 13 M28 30 L28 45"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="13" r="4.5" fill="#FFFFFF" />
      <circle cx="42" cy="13" r="4.5" fill="#FFFFFF" />
      <circle cx="28" cy="30" r="4" fill="#042C53" />
      <circle cx="28" cy="45" r="5" fill="#EF9F27" />
    </svg>
  );
}

export default function PaginaLogin() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosLogin>({ resolver: zodResolver(esquemaLogin) });

  function alEnviar(datos: DatosLogin) {
    // Sesión simulada: guardamos el correo en una cookie de prueba
    document.cookie = `sesion_simulada=${encodeURIComponent(datos.correo)}; path=/`;
    router.push("/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="grid min-h-[460px] w-full max-w-4xl overflow-hidden rounded-2xl bg-background ring-1 ring-foreground/10 md:grid-cols-[1.1fr_1fr]">
        {/* Panel izquierdo: solo en pantallas medianas y grandes */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#042C53] p-7 md:flex">
          <svg
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="puntos"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.4" fill="#185FA5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#puntos)" />
            <circle cx="92%" cy="8%" r="90" fill="#0C447C" />
            <circle cx="4%" cy="96%" r="70" fill="#0C447C" />
          </svg>

          <div className="relative flex items-center gap-3">
            <LogoYavix tamano={52} />
            <div>
              <p className="text-[22px] font-medium text-white">
                Yavix<span className="text-[#EF9F27]">-Logix</span>
              </p>
              <p className="text-xs text-[#85B7EB]">Gestión de inventario</p>
            </div>
          </div>

          <div className="relative">
            <p className="mb-4 text-xl leading-snug font-medium text-white">
              Cada caja, en su lugar.
              <br />
              Cada envío, a tiempo.
            </p>
            <ol>
              {PASOS.map((paso, indice) => {
                const esUltimo = indice === PASOS.length - 1;
                return (
                  <li key={paso}>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`size-3 shrink-0 rounded-full ${
                          esUltimo ? "bg-[#EF9F27]" : "bg-[#85B7EB]"
                        }`}
                      />
                      <span
                        className={`text-[13px] ${
                          esUltimo
                            ? "font-medium text-[#FAC775]"
                            : "text-[#B5D4F4]"
                        }`}
                      >
                        {paso}
                      </span>
                    </div>
                    {!esUltimo && (
                      <div className="my-0.5 ml-[5px] h-3.5 w-0.5 bg-[#378ADD]" />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Panel derecho: formulario */}
        <section className="flex flex-col justify-center p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3 md:hidden">
            <LogoYavix tamano={40} />
            <p className="text-lg font-medium">
              Yavix<span className="text-[#EF9F27]">-Logix</span>
            </p>
          </div>

          <p className="mb-1 text-[13px] text-muted-foreground">
            Bienvenida de nuevo
          </p>
          <h1 className="mb-1 text-2xl font-medium">Iniciar sesión</h1>
          <div className="mb-5 h-[3px] w-9 rounded-full bg-[#EF9F27]" />

          <form
            onSubmit={handleSubmit(alEnviar)}
            noValidate
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="correo">Correo electrónico</Label>
              <div className="relative">
                <Mail
                  className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="correo"
                  type="email"
                  placeholder="nombre@empresa.com"
                  className="pl-9"
                  aria-invalid={!!errors.correo}
                  {...register("correo")}
                />
              </div>
              {errors.correo && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.correo.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contrasena">Contraseña</Label>
              <div className="relative">
                <Lock
                  className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="contrasena"
                  type="password"
                  placeholder="Mínimo 8 caracteres"
                  className="pl-9"
                  aria-invalid={!!errors.contrasena}
                  {...register("contrasena")}
                />
              </div>
              {errors.contrasena && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.contrasena.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 w-full bg-[#185FA5] text-base text-white hover:bg-[#0C447C]"
            >
              Ingresar
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}