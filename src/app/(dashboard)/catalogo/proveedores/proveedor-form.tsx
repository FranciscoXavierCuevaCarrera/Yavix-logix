
"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Loader2, RotateCcw, Save } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  proveedorFormSchema,
  toProveedorFormValues,
  toProveedorPayload,
  type Proveedor,
  type ProveedorFormValues,
  type ProveedorInput,
} from "./proveedor-schema";

export interface ProveedorFormProps {
  /** Datos iniciales cuando el formulario se abre en modo edición. */
  initialData?: Partial<Proveedor> | null;
  /** Callback ejecutado con los datos validados y normalizados. */
  onSubmit?: (data: ProveedorInput) => Promise<void> | void;
  /** Callback opcional para cancelar y volver a la vista anterior. */
  onCancel?: () => void;
  /** Etiqueta personalizada para el botón principal de envío. */
  submitLabel?: string;
  /** Permite deshabilitar el formulario mientras se procesa una petición externa. */
  isLoading?: boolean;
}

export function ProveedorForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitLabel,
  isLoading = false,
}: ProveedorFormProps) {
  const isEditing = Boolean(initialData?.id || initialData?.ruc);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProveedorFormValues>({
    resolver: zodResolver(proveedorFormSchema),
    defaultValues: toProveedorFormValues(initialData),
    mode: "onTouched",
  });

  useEffect(() => {
    reset(toProveedorFormValues(initialData));
  }, [initialData, reset]);

  const busy = isSubmitting || isLoading;

  const resolvedSubmitLabel =
    submitLabel ?? (isEditing ? "Guardar cambios" : "Registrar proveedor");

  const handleFormSubmit = async (values: ProveedorFormValues) => {
    setSubmitError(null);

    const payload = toProveedorPayload(values);

    try {
      await onSubmit?.(payload);
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "No se pudo guardar la información del proveedor. Inténtalo nuevamente.";

      setSubmitError(message);
    }
  };

  const handleReset = () => {
    setSubmitError(null);
    reset(toProveedorFormValues(initialData));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Building2 className="size-5" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold text-slate-900">
              {isEditing ? "Editar proveedor" : "Registrar proveedor"}
            </CardTitle>

            <CardDescription className="text-sm text-slate-500">
              {isEditing
                ? "Actualiza los datos fiscales y de contacto del proveedor seleccionado."
                : "Completa la información fiscal y de contacto para incorporar un nuevo proveedor al catálogo."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        <CardContent className="space-y-5 py-6">
          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              {submitError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="proveedor-ruc" className="text-slate-700">
                RUC <span className="text-red-600">*</span>
              </Label>

              <Input
                id="proveedor-ruc"
                type="text"
                inputMode="numeric"
                maxLength={13}
                autoComplete="off"
                placeholder="1790016919001"
                disabled={busy}
                aria-invalid={Boolean(errors.ruc)}
                aria-describedby={
                  errors.ruc ? "proveedor-ruc-error" : "proveedor-ruc-hint"
                }
                className="h-10 border-slate-200 bg-white font-mono text-sm tracking-wide tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("ruc")}
              />

              {errors.ruc ? (
                <p
                  id="proveedor-ruc-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.ruc.message}
                </p>
              ) : (
                <p id="proveedor-ruc-hint" className="text-xs text-slate-500">
                  13 dígitos numéricos sin guiones ni espacios.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="proveedor-razon-social"
                className="text-slate-700"
              >
                Razón social <span className="text-red-600">*</span>
              </Label>

              <Input
                id="proveedor-razon-social"
                type="text"
                maxLength={150}
                autoComplete="organization"
                placeholder="Ej. Importadora Tecnológica Andina S.A."
                disabled={busy}
                aria-invalid={Boolean(errors.razonSocial)}
                aria-describedby={
                  errors.razonSocial
                    ? "proveedor-razon-social-error"
                    : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("razonSocial")}
              />

              {errors.razonSocial ? (
                <p
                  id="proveedor-razon-social-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.razonSocial.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proveedor-contacto" className="text-slate-700">
              Contacto{" "}
              <span className="text-xs font-normal text-slate-400">
                (opcional)
              </span>
            </Label>

            <Input
              id="proveedor-contacto"
              type="text"
              maxLength={100}
              autoComplete="name"
              placeholder="Ej. María Fernanda López"
              disabled={busy}
              aria-invalid={Boolean(errors.contacto)}
              aria-describedby={
                errors.contacto ? "proveedor-contacto-error" : undefined
              }
              className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
              {...register("contacto")}
            />

            {errors.contacto ? (
              <p
                id="proveedor-contacto-error"
                role="alert"
                className="text-xs font-medium text-red-600"
              >
                {errors.contacto.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="proveedor-email" className="text-slate-700">
                Email{" "}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </Label>

              <Input
                id="proveedor-email"
                type="email"
                maxLength={120}
                autoComplete="email"
                placeholder="Ej. compras@proveedor.ec"
                disabled={busy}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? "proveedor-email-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("email")}
              />

              {errors.email ? (
                <p
                  id="proveedor-email-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proveedor-telefono" className="text-slate-700">
                Teléfono{" "}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </Label>

              <Input
                id="proveedor-telefono"
                type="tel"
                maxLength={20}
                autoComplete="tel"
                placeholder="Ej. +593 99 452 8810"
                disabled={busy}
                aria-invalid={Boolean(errors.telefono)}
                aria-describedby={
                  errors.telefono ? "proveedor-telefono-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("telefono")}
              />

              {errors.telefono ? (
                <p
                  id="proveedor-telefono-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.telefono.message}
                </p>
              ) : null}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3.5">
          <Button
            type="button"
            variant="ghost"
            disabled={busy || !isDirty}
            onClick={handleReset}
            className="h-10 text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Restablecer
          </Button>

          <div className="flex items-center gap-2.5">
            {onCancel ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onCancel}
                className="h-10 border-slate-200 bg-white px-4 text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </Button>
            ) : null}

            <Button
              type="submit"
              disabled={busy}
              className="h-10 bg-indigo-600 px-4 text-white hover:bg-indigo-700 focus-visible:ring-indigo-600/30"
            >
              {busy ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  {resolvedSubmitLabel}
                </>
              )}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
