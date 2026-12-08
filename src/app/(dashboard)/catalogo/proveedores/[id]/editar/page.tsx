
import { EditarProveedorClient } from "./editar-proveedor-client";

interface EditarProveedorPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarProveedorPage({
  params,
}: EditarProveedorPageProps) {
  const { id } = await params;

  return <EditarProveedorClient id={id} />;
}
