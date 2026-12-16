
import { redirect } from "next/navigation";
import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import PedidoForm from "../pedido-form";

export default async function NuevoPedidoPage() {
    const rol = await obtenerRolActual();

    if (!rol) {
        redirect("/login");
    }

    if (!puedeVerModulo(rol, "pedidos")) {
        redirect("/catalogo");
    }

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Crear pedido</h1>
                <p className="text-muted-foreground">
                    Registra un nuevo pedido de venta.
                </p>
            </div>

            <PedidoForm />
        </div>
    );
}
