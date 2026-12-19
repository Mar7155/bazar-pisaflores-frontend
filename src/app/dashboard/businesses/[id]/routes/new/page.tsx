import { notFound } from "next/navigation";
import { getOwnerBusinessesById, getBusinessTravelRoute } from "@/lib/api";
import { RouteForm } from "@/components/travels/route-form";

export const metadata = {
  title: "Nueva ruta | Bazar Pisaflores",
};

export default async function NewTravelRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  // ?repeat=<id> prefabrica la ruta con los datos de otra. Se resuelve en el
  // servidor para que el formulario abra ya lleno, sin un salto visible.
  const repeatId = typeof sp.repeat === "string" ? sp.repeat : null;

  const [negocio, origen] = await Promise.all([
    getOwnerBusinessesById(id),
    repeatId ? getBusinessTravelRoute(id, repeatId) : Promise.resolve(null),
  ]);

  if (!negocio) notFound();

  return <RouteForm businessId={id} repeatFrom={origen ?? undefined} />;
}
