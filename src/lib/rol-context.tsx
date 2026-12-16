"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Rol } from "@/lib/permissions";

const RolContext = createContext<Rol | null>(null);

type PropiedadesRolProvider = {
  rol: Rol;
  children: ReactNode;
};

// Recibe el rol desde el servidor y lo deja disponible para las pantallas de cliente.
export function RolProvider({ rol, children }: PropiedadesRolProvider) {
  return <RolContext.Provider value={rol}>{children}</RolContext.Provider>;
}

export function useRol(): Rol {
  const rol = useContext(RolContext);

  if (rol === null) {
    throw new Error("useRol debe usarse dentro de un RolProvider");
  }

  return rol;
}