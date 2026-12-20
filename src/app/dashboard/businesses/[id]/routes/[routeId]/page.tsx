import { notFound } from "next/navigation";
import { getOwnerBusinessesById, getBusinessTravelRoute } from "@/lib/api";
import { RouteForm } from "@/components/travels/route-form";
import { MediaManager } from "@/components/dashboard/media-manager";

export const metadata = {
  title: "Editar ruta | Bazar Pisaflores",
};

/** Mismo tope que aplica el backend al confirmar la subida. */
const MAX_FOTOS_RUTA = 5;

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

  return (
    <div className="flex flex-col gap-6">
      <RouteForm businessId={id} route={ruta} />

      {/*
        Las fotos van aparte del formulario: se suben de inmediato contra S3, no
        al guardar. Mezclarlas con los campos haria creer que se pierden si no
        se pulsa "Guardar cambios".
      */}
      <div className="px-4 pb-6 sm:px-6">
        <MediaManager
          entityType="travel_route"
          entityId={ruta.id}
          businessId={id}
          currentImages={ruta.images ?? []}
          maxImages={MAX_FOTOS_RUTA}
          title="Fotos del transporte"
          description="Muestra cómo es la unidad: los viajeros deciden con esto. Se guardan al subirlas, sin esperar a Guardar cambios."
        />
      </div>
    </div>
  );
}
