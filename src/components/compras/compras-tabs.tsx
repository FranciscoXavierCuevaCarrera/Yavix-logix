"use client";

import {
  type ComprasProductoRow,
  ProductsPanel,
} from "@/components/compras/products-panel";
import {
  type ComprasProveedorRow,
  SuppliersPanel,
} from "@/components/compras/suppliers-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ComprasTabsProps {
  productos: ComprasProductoRow[];
  proveedores: ComprasProveedorRow[];
  canEdit: boolean;
}

export function ComprasTabs({
  productos,
  proveedores,
  canEdit,
}: ComprasTabsProps) {
  return (
    <Tabs defaultValue="productos" className="space-y-6">
      <TabsList>
        <TabsTrigger value="productos">
          Catálogo de Productos ({productos.length})
        </TabsTrigger>
        <TabsTrigger value="proveedores">
          Proveedores ({proveedores.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="productos">
        <ProductsPanel productos={productos} canEdit={canEdit} />
      </TabsContent>

      <TabsContent value="proveedores">
        <SuppliersPanel proveedores={proveedores} canEdit={canEdit} />
      </TabsContent>
    </Tabs>
  );
}
