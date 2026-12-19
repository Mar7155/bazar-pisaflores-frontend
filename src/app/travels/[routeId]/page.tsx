import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Banknote, Camera, Clock, MapPin, Package, User, Users,
} from "lucide-react";
import { getTravelRoutes, type TravelRoute } from "@/lib/api";
import { getImageUrl, getWhatsAppLink, formatDuration } from "@/lib/utils";

export const metadata = {
  title: "Detalle del viaje | Bazar Pisaflores",
};

/** Lee lo que vive dentro de `waypoints`: paradas, costo y transportista. */
function leerExtras(route: TravelRoute) {
  const w = (route.waypoints ?? {}) as Record<string, unknown>;
  const stops = Array.isArray(w.stops)
    ? (w.stops as { name?: string; lat: number; lng: number }[])
    : [];
  // Las paradas siguen en `waypoints`, que es su sitio. El costo y el
  // transportista ya vienen en columnas propias (migracion 007).
  const fare = route.fare !== null ? Number(route.fare) : null;
  return {
    stops,
    fare: fare !== null && Number.isFinite(fare) && fare > 0 ? fare : null,
    driverName:  route.driver_name  || null,
    driverPhone: route.driver_phone || null,
  };
}

export default async function TravelRouteDetailPage({
  params,
}: {
  params: Promise<{ routeId: string }>;
}) {
  const { routeId } = await params;

  // No hay endpoint publico para una sola ruta; se busca en la primera pagina
  // amplia. Ver los pendientes: conviene un GET /travel-routes/:id publico.
  const { data } = await getTravelRoutes({ limit: 200 });
  const route = data.find(r => r.id === routeId);
  if (!route) notFound();

  const { stops, fare, driverName, driverPhone } = leerExtras(route);
  const fotos = route.images ?? [];
  const salida = new Date(route.departure_time);
  const duracion = formatDuration(route.estimated_duration);
  const telefono = driverPhone || route.phone;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
      <div className="flex items-center gap-2">
        <Link
          href="/travels"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span className="sr-only">Volver a los viajes</span>
        </Link>
        <h1 className="font-display text-xl font-bold">Detalle del viaje</h1>
      </div>

      {/* Trayecto */}
      <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <p className="flex flex-wrap items-center gap-2 font-display text-2xl font-bold">
          {route.origin_name}
          <ArrowRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          {route.dest_name}
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {salida.toLocaleString("es-MX", { dateStyle: "full", timeStyle: "short" })}
          </span>
          {duracion && <span>Dura ~{duracion}</span>}
        </p>

        {stops.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              Paradas en el camino
            </h2>
            <ol className="mt-1 flex flex-col gap-1 pl-6">
              {stops.map((s, i) => (
                <li key={i} className="list-decimal text-base text-muted-foreground">
                  {s.name || `Parada ${i + 1}`}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Capacidad y precio */}
      <section className="grid gap-3 sm:grid-cols-2">
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-base">
          <Users className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <span className="font-bold">{route.available_seats}</span> lugar
            {route.available_seats !== 1 ? "es" : ""} libre
            {route.available_seats !== 1 ? "s" : ""}
          </span>
        </p>
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-base">
          <Banknote className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          {fare
            ? <span><span className="font-bold">${fare}</span> por lugar</span>
            : <span className="text-muted-foreground">Precio a convenir</span>}
        </p>
        {route.accepts_packages && (
          <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-base sm:col-span-2">
            <Package className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            Acepta encomiendas
          </p>
        )}
      </section>

      {/* Quién maneja */}
      <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <User className="h-5 w-5 text-primary" aria-hidden="true" />
          Quién te lleva
        </h2>
        <p className="text-base">
          <span className="font-bold">{driverName || route.businessName || "Transportista"}</span>
          {driverName && route.businessName && (
            <span className="text-muted-foreground"> · {route.businessName}</span>
          )}
        </p>
        {telefono && (
          <a
            href={getWhatsAppLink(telefono, `Hola, me interesa el viaje de ${route.origin_name} a ${route.dest_name}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex min-h-14 items-center justify-center gap-2 rounded-lg bg-primary text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Escribir por WhatsApp
          </a>
        )}
      </section>

      {/* Fotos del transporte */}
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <Camera className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Cómo es la unidad
        </h2>

        {fotos.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {fotos.map((foto) => (
              <li
                key={foto.id}
                className="relative aspect-[3/4] overflow-hidden rounded-lg bg-muted"
              >
                <Image
                  src={getImageUrl(foto.s3_key, "md")}
                  alt={`Transporte de ${route.origin_name} a ${route.dest_name}`}
                  fill
                  className="object-cover"
                  sizes="(min-width: 640px) 33vw, 50vw"
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
            Quien ofrece este viaje todavía no subió fotos de la unidad.
            Pregúntale por WhatsApp cómo es.
          </p>
        )}
      </section>
    </div>
  );
}
