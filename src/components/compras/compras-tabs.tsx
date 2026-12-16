"use client";

import {
  type ComprasOrdenRow,
  OrdersPanel,
} from "@/components/compras/orders-panel";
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
  ordenes: ComprasOrdenRow[];
  productos: ComprasProductoRow[];
  proveedores: ComprasProveedorRow[];
  canEdit: boolean;
}

export function ComprasTabs({
  ordenes,
  productos,
  proveedores,
  canEdit,
}: ComprasTabsProps) {
  return (
    <Tabs defaultValue="ordenes" className="space-y-6">
      <TabsList>
        <TabsTrigger value="ordenes">
          Órdenes de Compra ({ordenes.length})
        </TabsTrigger>
        <TabsTrigger value="productos">
          Catálogo de Productos ({productos.length})
        </TabsTrigger>
        <TabsTrigger value="proveedores">
          Proveedores ({proveedores.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="ordenes">
        <OrdersPanel ordenes={ordenes} canEdit={canEdit} />
      </TabsContent>

      <TabsContent value="productos">
        <ProductsPanel productos={productos} canEdit={canEdit} />
      </TabsContent>

      <TabsContent value="proveedores">
        <SuppliersPanel proveedores={proveedores} canEdit={canEdit} />
      </TabsContent>
    </Tabs>
  );
}
