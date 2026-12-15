
"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type BarcodeScannerInputProps = {
  onScan: (codigo: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function BarcodeScannerInput({
  onScan,
  placeholder = "Escanee o escriba el código y presione Enter",
  disabled = false,
  className,
}: BarcodeScannerInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [valor, setValor] = React.useState("")

  React.useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled])

  function manejarTecla(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return
    e.preventDefault()

    const codigo = valor.trim().toUpperCase()
    if (!codigo) return

    // Limpiar el campo antes de procesar el código
    setValor("")

    // Recuperar el foco después de actualizar el campo
    requestAnimationFrame(() => {
      if (!disabled) inputRef.current?.focus()
    })

    // Procesar el código escaneado
    onScan(codigo)
  }

  return (
    <Input
      ref={inputRef}
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      onKeyDown={manejarTecla}
      placeholder={placeholder}
      disabled={disabled}
      autoComplete="off"
      aria-label="Escáner de código de barras"
      className={cn(
        "h-12 w-full font-mono text-lg tabular-nums focus-visible:ring-2 focus-visible:ring-indigo-600",
        className
      )}
    />
  )
}
