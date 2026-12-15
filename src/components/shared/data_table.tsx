"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export type Columna<T> = {
  clave: string
  titulo: string
  render: (fila: T) => React.ReactNode
  alinearDerecha?: boolean
  esCodigo?: boolean
}

type DataTableProps<T> = {
  columnas: Columna<T>[]
  datos: T[]
  textoBusqueda: (fila: T) => string
  placeholderBusqueda?: string
  filasPorPagina?: number
}

export function DataTable<T>({
  columnas,
  datos,
  textoBusqueda,
  placeholderBusqueda = "Buscar por serial o SKU...",
  filasPorPagina = 10,
}: DataTableProps<T>) {
  const [busqueda, setBusqueda] = React.useState("")
  const [pagina, setPagina] = React.useState(1)

  const filtrados = React.useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return datos
    return datos.filter((fila) => textoBusqueda(fila).toLowerCase().includes(q))
  }, [datos, busqueda, textoBusqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / filasPorPagina))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * filasPorPagina
  const visibles = filtrados.slice(inicio, inicio + filasPorPagina)

  return (
    <div className="space-y-3">
      <Input
        value={busqueda}
        onChange={(e) => {
          setBusqueda(e.target.value)
          setPagina(1)
        }}
        placeholder={placeholderBusqueda}
        aria-label={placeholderBusqueda}
        className="h-11 max-w-sm"
      />

      <div className="rounded-lg border border-slate-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              {columnas.map((col) => (
                <TableHead
                  key={col.clave}
                  className={cn(col.alinearDerecha && "text-right")}
                >
                  {col.titulo}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columnas.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  Sin resultados
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((fila, i) => (
                <TableRow key={inicio + i}>
                  {columnas.map((col) => (
                    <TableCell
                      key={col.clave}
                      className={cn(
                        col.alinearDerecha && "text-right tabular-nums",
                        col.esCodigo && "font-mono tabular-nums"
                      )}
                    >
                      {col.render(fila)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Página {paginaActual} de {totalPaginas} · {filtrados.length} resultados
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-11 px-3"
            disabled={paginaActual <= 1}
            onClick={() => setPagina(paginaActual - 1)}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            className="h-11 px-3"
            disabled={paginaActual >= totalPaginas}
            onClick={() => setPagina(paginaActual + 1)}
          >
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  )
}