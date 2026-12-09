"use client";

import { Package, Pencil, Plus, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createProductoAction,
  toggleProductoActivoAction,
  updateProductoAction,
} from "@/actions/compras.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface ComprasProductoRow {
  id: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantiaCliente: number;
  mesesGarantiaProveedor: number;
  stockMinimo: number;
  costoPromedio: string;
  precioVenta: string;
  activo: boolean;
}

interface ProductsPanelProps {
  productos: ComprasProductoRow[];
  canEdit: boolean;
}

export function ProductsPanel({ productos, canEdit }: ProductsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ComprasProductoRow | null>(null);

  const [sku, setSku] = useState("");
  const [nombre, setNombre] = useState("");
  const [marca, setMarca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [requiereSerie, setRequiereSerie] = useState<boolean>(true);
  const [mesesGarantiaCliente, setMesesGarantiaCliente] = useState("12");
  const [mesesGarantiaProveedor, setMesesGarantiaProveedor] = useState("12");
  const [stockMinimo, setStockMinimo] = useState("5");
  const [costoPromedio, setCostoPromedio] = useState("0.00");
  const [precioVenta, setPrecioVenta] = useState("0.00");
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = productos.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.sku.toLowerCase().includes(q) ||
      p.nombre.toLowerCase().includes(q) ||
      p.marca.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditing(null);
    setSku("");
    setNombre("");
    setMarca("");
    setCategoria("");
    setRequiereSerie(true);
    setMesesGarantiaCliente("12");
    setMesesGarantiaProveedor("12");
    setStockMinimo("5");
    setCostoPromedio("0.00");
    setPrecioVenta("0.00");
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (prod: ComprasProductoRow) => {
    setEditing(prod);
    setSku(prod.sku);
    setNombre(prod.nombre);
    setMarca(prod.marca);
    setCategoria(prod.categoria);
    setRequiereSerie(prod.requiereSerie);
    setMesesGarantiaCliente(String(prod.mesesGarantiaCliente));
    setMesesGarantiaProveedor(String(prod.mesesGarantiaProveedor));
    setStockMinimo(String(prod.stockMinimo));
    setCostoPromedio(prod.costoPromedio);
    setPrecioVenta(prod.precioVenta);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canEdit) return;
    setFormError(null);

    startTransition(async () => {
      const payload = {
        sku,
        nombre,
        marca,
        categoria,
        requiereSerie,
        mesesGarantiaCliente: Number(mesesGarantiaCliente),
        mesesGarantiaProveedor: Number(mesesGarantiaProveedor),
        stockMinimo: Number(stockMinimo),
        costoPromedio,
        precioVenta,
      };

      const result = editing
        ? await updateProductoAction({
            id: editing.id,
            ...payload,
            activo: editing.activo,
          })
        : await createProductoAction({
            ...payload,
            activo: true,
          });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setDialogOpen(false);
      setFeedback({
        type: "success",
        text: result.message ?? "Producto guardado.",
      });
      router.refresh();
    });
  };

  const handleToggle = (prod: ComprasProductoRow) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleProductoActivoAction({
        id: prod.id,
        activo: !prod.activo,
      });

      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      setFeedback({
        type: "success",
        text: result.message ?? "Estado actualizado.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por SKU, nombre, marca o categoría..."
            className="bg-white"
          />
        </div>

        {canEdit ? (
          <Button
            type="button"
            onClick={openCreate}
            className="gap-2 bg-slate-900 text-white hover:bg-slate-800"
          >
            <Plus className="size-4" />
            Nuevo producto
          </Button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>SKU</TableHead>
              <TableHead>Producto</TableHead>
              <TableHead>Control</TableHead>
              <TableHead>Garantía (Cli/Prov)</TableHead>
              <TableHead className="text-right">Stock Mín.</TableHead>
              <TableHead className="text-right">Costo Prom.</TableHead>
              <TableHead className="text-right">Precio Venta</TableHead>
              <TableHead>Estado</TableHead>
              {canEdit ? (
                <TableHead className="text-right">Acciones</TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 9 : 8}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No se encontraron productos en el catálogo.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((prod) => (
                <TableRow key={prod.id}>
                  <TableCell className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {prod.sku}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-slate-900">{prod.nombre}</p>
                    <p className="text-xs text-slate-500">
                      {prod.marca} · {prod.categoria}
                    </p>
                  </TableCell>
                  <TableCell>
                    {prod.requiereSerie ? (
                      <Badge className="border border-blue-300 bg-blue-100 text-blue-800">
                        Serializado
                      </Badge>
                    ) : (
                      <Badge className="border border-slate-300 bg-slate-100 text-slate-700">
                        Accesorio
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-700 tabular-nums">
                    {prod.mesesGarantiaCliente}m / {prod.mesesGarantiaProveedor}m
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-slate-800 tabular-nums">
                    {prod.stockMinimo}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium text-slate-800 tabular-nums">
                    ${prod.costoPromedio}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    ${prod.precioVenta}
                  </TableCell>
                  <TableCell>
                    {prod.activo ? (
                      <Badge className="border border-emerald-300 bg-emerald-100 text-emerald-800">
                        Activo
                      </Badge>
                    ) : (
                      <Badge className="border border-rose-300 bg-rose-100 text-rose-800">
                        Inactivo
                      </Badge>
                    )}
                  </TableCell>
                  {canEdit ? (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => openEdit(prod)}
                          className="gap-1.5"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleToggle(prod)}
                          className={
                            prod.activo
                              ? "gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                              : "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }
                        >
                          <Power className="size-3.5" />
                          {prod.activo ? "Desactivar" : "Activar"}
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {canEdit ? (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="size-4" />
                {editing ? "Editar producto" : "Nuevo producto"}
              </DialogTitle>
              <DialogDescription>
                {editing
                  ? "Cualquier cambio en costo promedio o precio de venta se registra automáticamente en LogAuditoriaSistema."
                  : "Define el SKU, tipo de trazabilidad y parámetros de garantía y costos."}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError ? (
                <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-sku">SKU</Label>
                  <Input
                    id="prod-sku"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    placeholder="LAP-DELL-5440"
                    className="font-mono uppercase tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Trazabilidad</Label>
                  <Select
                    value={requiereSerie ? "SERIAL" : "ACCESORIO"}
                    onValueChange={(val) => setRequiereSerie(val === "SERIAL")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SERIAL">
                        Serializado (requiereSerie: true)
                      </SelectItem>
                      <SelectItem value="ACCESORIO">
                        Accesorio por cantidad
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-nombre">Nombre</Label>
                <Input
                  id="prod-nombre"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Laptop Dell Latitude 5440 16GB/512GB"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-marca">Marca</Label>
                  <Input
                    id="prod-marca"
                    required
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="Dell"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-categoria">Categoría</Label>
                  <Input
                    id="prod-categoria"
                    required
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    placeholder="Computación"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-gar-cli">Garantía Cli. (meses)</Label>
                  <Input
                    id="prod-gar-cli"
                    type="number"
                    min={0}
                    required
                    value={mesesGarantiaCliente}
                    onChange={(e) => setMesesGarantiaCliente(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-gar-prov">Garantía Prov. (meses)</Label>
                  <Input
                    id="prod-gar-prov"
                    type="number"
                    min={0}
                    required
                    value={mesesGarantiaProveedor}
                    onChange={(e) => setMesesGarantiaProveedor(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-min">Stock mínimo</Label>
                  <Input
                    id="prod-min"
                    type="number"
                    min={0}
                    required
                    value={stockMinimo}
                    onChange={(e) => setStockMinimo(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-costo">Costo promedio (USD)</Label>
                  <Input
                    id="prod-costo"
                    required
                    inputMode="decimal"
                    value={costoPromedio}
                    onChange={(e) => setCostoPromedio(e.target.value)}
                    placeholder="850.00"
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-precio">Precio de venta (USD)</Label>
                  <Input
                    id="prod-precio"
                    required
                    inputMode="decimal"
                    value={precioVenta}
                    onChange={(e) => setPrecioVenta(e.target.value)}
                    placeholder="1120.00"
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-slate-900 text-white hover:bg-slate-800"
                >
                  {isPending ? "Guardando..." : "Guardar producto"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
