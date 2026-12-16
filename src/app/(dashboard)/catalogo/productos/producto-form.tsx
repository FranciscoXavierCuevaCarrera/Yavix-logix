"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Package, RotateCcw, Save } from "lucide-react";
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
  productoFormSchema,
  toProductoFormValues,
  toProductoPayload,
  type Producto,
  type ProductoFormValues,
  type ProductoInput,
} from "./producto-schema";

export interface ProductoFormProps {
  /** Datos iniciales cuando el formulario se abre en modo edición. */
  initialData?: Partial<Producto> | null;
  /** Callback ejecutado con los datos validados y normalizados. */
  onSubmit?: (data: ProductoInput) => Promise<void> | void;
  /** Callback opcional para cancelar y volver a la vista anterior. */
  onCancel?: () => void;
  /** Etiqueta personalizada para el botón principal de envío. */
  submitLabel?: string;
  /** Permite deshabilitar el formulario mientras se procesa una petición externa. */
  isLoading?: boolean;
}

export function ProductoForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitLabel,
  isLoading = false,
}: ProductoFormProps) {
  const isEditing = Boolean(initialData?.id || initialData?.sku);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const initialValues = toProductoFormValues(initialData);
  const initialKey = JSON.stringify({
    id: initialData?.id ?? null,
    isEditing,
    ...initialValues,
  });
  const lastSyncedKeyRef = useRef<string>(initialKey);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductoFormValues>({
    resolver: zodResolver(productoFormSchema),
    defaultValues: initialValues,
    mode: "onTouched",
  });

  useEffect(() => {
    if (lastSyncedKeyRef.current === initialKey) {
      return;
    }

    lastSyncedKeyRef.current = initialKey;
    reset(toProductoFormValues(initialData));
  }, [initialData, initialKey, reset]);

  const busy = isSubmitting || isLoading;
  const resolvedSubmitLabel =
    submitLabel ?? (isEditing ? "Guardar cambios" : "Registrar producto");

  const handleFormSubmit = async (values: ProductoFormValues) => {
    setSubmitError(null);
    const payload = toProductoPayload(values);

    try {
      await onSubmit?.(payload);
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "No se pudo guardar la información del producto. Inténtalo nuevamente.";
      setSubmitError(message);
    }
  };

  const handleReset = () => {
    setSubmitError(null);
    reset(toProductoFormValues(initialData));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Package className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold text-slate-900">
              {isEditing ? "Editar producto" : "Registrar producto"}
            </CardTitle>
            <CardDescription className="text-sm text-slate-500">
              {isEditing
                ? "Actualiza la ficha técnica, parámetros de inventario y precio de venta del producto."
                : "Completa los datos generales y parámetros operativos para incorporar un nuevo producto al catálogo."}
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
              <Label htmlFor="producto-sku" className="text-slate-700">
                SKU <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-sku"
                type="text"
                maxLength={50}
                autoComplete="off"
                placeholder="CEL-SAM-S24-256"
                disabled={busy}
                aria-invalid={Boolean(errors.sku)}
                aria-describedby={
                  errors.sku ? "producto-sku-error" : "producto-sku-hint"
                }
                className="h-10 border-slate-200 bg-white font-mono text-sm tracking-wide tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("sku")}
              />
              {errors.sku ? (
                <p
                  id="producto-sku-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.sku.message}
                </p>
              ) : (
                <p id="producto-sku-hint" className="text-xs text-slate-500">
                  Código único sin espacios.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="producto-nombre" className="text-slate-700">
                Nombre <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-nombre"
                type="text"
                maxLength={150}
                autoComplete="off"
                placeholder="Ej. Smartphone Galaxy S24 256GB Negro"
                disabled={busy}
                aria-invalid={Boolean(errors.nombre)}
                aria-describedby={
                  errors.nombre ? "producto-nombre-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("nombre")}
              />
              {errors.nombre ? (
                <p
                  id="producto-nombre-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.nombre.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="producto-marca" className="text-slate-700">
                Marca <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-marca"
                type="text"
                maxLength={80}
                autoComplete="off"
                placeholder="Ej. Samsung"
                disabled={busy}
                aria-invalid={Boolean(errors.marca)}
                aria-describedby={
                  errors.marca ? "producto-marca-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("marca")}
              />
              {errors.marca ? (
                <p
                  id="producto-marca-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.marca.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="producto-categoria" className="text-slate-700">
                Categoría <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-categoria"
                type="text"
                maxLength={80}
                autoComplete="off"
                placeholder="Ej. Celulares"
                disabled={busy}
                aria-invalid={Boolean(errors.categoria)}
                aria-describedby={
                  errors.categoria ? "producto-categoria-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("categoria")}
              />
              {errors.categoria ? (
                <p
                  id="producto-categoria-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.categoria.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="producto-meses-garantia" className="text-slate-700">
                Meses de garantía <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-meses-garantia"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                disabled={busy}
                aria-invalid={Boolean(errors.mesesGarantia)}
                aria-describedby={
                  errors.mesesGarantia
                    ? "producto-meses-garantia-error"
                    : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("mesesGarantia", { valueAsNumber: true })}
              />
              {errors.mesesGarantia ? (
                <p
                  id="producto-meses-garantia-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.mesesGarantia.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="producto-stock-minimo" className="text-slate-700">
                Stock mínimo <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-stock-minimo"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                disabled={busy}
                aria-invalid={Boolean(errors.stockMinimo)}
                aria-describedby={
                  errors.stockMinimo ? "producto-stock-minimo-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("stockMinimo", { valueAsNumber: true })}
              />
              {errors.stockMinimo ? (
                <p
                  id="producto-stock-minimo-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.stockMinimo.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="producto-precio-venta" className="text-slate-700">
                Precio de venta (USD) <span className="text-red-600">*</span>
              </Label>
              <Input
                id="producto-precio-venta"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                disabled={busy}
                aria-invalid={Boolean(errors.precioVenta)}
                aria-describedby={
                  errors.precioVenta ? "producto-precio-venta-error" : undefined
                }
                className="h-10 border-slate-200 bg-white text-sm tabular-nums focus-visible:border-indigo-600 focus-visible:ring-indigo-600/20"
                {...register("precioVenta", { valueAsNumber: true })}
              />
              {errors.precioVenta ? (
                <p
                  id="producto-precio-venta-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.precioVenta.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="producto-requiere-serie"
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 transition-colors hover:bg-slate-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
              >
                <input
                  id="producto-requiere-serie"
                  type="checkbox"
                  disabled={busy}
                  aria-invalid={Boolean(errors.requiereSerie)}
                  aria-describedby={
                    errors.requiereSerie
                      ? "producto-requiere-serie-error"
                      : "producto-requiere-serie-hint"
                  }
                  className="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600/20"
                  {...register("requiereSerie")}
                />
                <div className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-800">
                    Requiere serie
                  </span>
                  <span
                    id="producto-requiere-serie-hint"
                    className="block text-xs text-slate-500"
                  >
                    Control individual por número de serie o IMEI.
                  </span>
                </div>
              </label>
              {errors.requiereSerie ? (
                <p
                  id="producto-requiere-serie-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.requiereSerie.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="producto-activo"
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 transition-colors hover:bg-slate-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
              >
                <input
                  id="producto-activo"
                  type="checkbox"
                  disabled={busy}
                  aria-invalid={Boolean(errors.activo)}
                  aria-describedby={
                    errors.activo
                      ? "producto-activo-error"
                      : "producto-activo-hint"
                  }
                  className="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600/20"
                  {...register("activo")}
                />
                <div className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-800">
                    Activo
                  </span>
                  <span
                    id="producto-activo-hint"
                    className="block text-xs text-slate-500"
                  >
                    Habilitado para compras, inventario y pedidos.
                  </span>
                </div>
              </label>
              {errors.activo ? (
                <p
                  id="producto-activo-error"
                  role="alert"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.activo.message}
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
              className="h-11 min-h-11 bg-indigo-600 px-5 text-white hover:bg-indigo-700 focus-visible:ring-indigo-600/30"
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
