import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  ClipboardList,
  Package,
  PackageCheck,
  RotateCcw,
  Settings,
  ShoppingCart,
  Truck,
} from "lucide-react";

export type ModuloId =
  | "catalogo"
  | "inventario"
  | "compras"
  | "recepcion"
  | "traslados"
  | "pedidos"
  | "despachos"
  | "rma"
  | "reportes"
  | "admin";

export type Modulo = {
  id: ModuloId;
  etiqueta: string;
  href: string;
  icono: LucideIcon;
};

export const MODULOS: Modulo[] = [
  {
    id: "catalogo",
    etiqueta: "Catálogo",
    href: "/catalogo",
    icono: Package,
  },
  {
    id: "inventario",
    etiqueta: "Inventario",
    href: "/inventario",
    icono: Boxes,
  },
  {
    id: "compras",
    etiqueta: "Compras",
    href: "/compras",
    icono: ShoppingCart,
  },
  {
    id: "recepcion",
    etiqueta: "Recepción",
    href: "/recepcion",
    icono: PackageCheck,
  },
  {
    id: "traslados",
    etiqueta: "Traslados",
    href: "/traslados",
    icono: ArrowLeftRight,
  },
  {
    id: "pedidos",
    etiqueta: "Pedidos",
    href: "/pedidos",
    icono: ClipboardList,
  },
  {
    id: "despachos",
    etiqueta: "Despachos",
    href: "/despachos",
    icono: Truck,
  },
  {
    id: "rma",
    etiqueta: "RMA",
    href: "/rma",
    icono: RotateCcw,
  },
  {
    id: "reportes",
    etiqueta: "Reportes",
    href: "/reportes",
    icono: BarChart3,
  },
  {
    id: "admin",
    etiqueta: "Admin",
    href: "/admin",
    icono: Settings,
  },
];
