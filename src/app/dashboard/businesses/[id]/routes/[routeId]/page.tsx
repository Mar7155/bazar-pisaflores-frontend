import { notFound } from "next/navigation";
import { getOwnerBusinessesById, getBusinessTravelRoute } from "@/lib/api";
import { RouteForm } from "@/components/travels/route-form";

export const metadata = {
  title: "Editar ruta | Bazar Pisaflores",
};

export default async function EditTravelRoutePage({
  params,
}: {
  params: Promise<{ id: string; routeId: string }>;
}) {
  const { id, routeId } = await params;

  const [negocio, ruta] = await Promise.all([
    getOwnerBusinessesById(id),
    getBusinessTravelRoute(id, routeId),
  ]);

  if (!negocio || !ruta) notFound();

  return <RouteForm businessId={id} route={ruta} />;
}
