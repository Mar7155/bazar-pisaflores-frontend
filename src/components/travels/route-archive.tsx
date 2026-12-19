"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, RotateCcw, Copy, Archive } from "lucide-react";
import { restoreTravelRoute, type TravelRoute } from "@/lib/api";
import { appToast } from "@/lib/toast";

/**
 * Rutas archivadas de un negocio.
 *
 * Una ruta archivada conserva su trayecto, sus paradas y sus fotos. Desde aqui
 * se puede repetir (crea una nueva, con fecha nueva, editable antes de
 * guardar) o restaurar (la devuelve tal cual a la lista activa).
 */
export function RouteArchive({
  businessId,
  routes,
  enElTope,
}: {
  businessId: string;
  routes: TravelRoute[];
  /** Si el negocio llego al limite, restaurar no cabe: el backend lo rechaza. */
  enElTope: boolean;
}) {
  const router = useRouter();
  const [restaurando, setRestaurando] = useState<string | null>(null);

  if (routes.length === 0) return null;

  const restaurar = async (route: TravelRoute) => {
    setRestaurando(route.id);
    try {
      await restoreTravelRoute(businessId, route.id);
      appToast.success("Ruta restaurada", {
        description: "Vuelve a aparecer para los viajeros.",
      });
      router.refresh();
    } catch (err) {
      appToast.error(
        err instanceof Error ? err.message : "No se pudo restaurar la ruta."
      );
    } finally {
      setRestaurando(null);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Archive className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-lg font-bold text-foreground">
          Archivo ({routes.length})
        </h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Viajes que ya pasaron o que archivaste. Se guardan completos: puedes
        repetirlos con una fecha nueva sin volver a trazar el camino.
      </p>

      <ul className="flex flex-col gap-3">
        {routes.map((route) => (
          <li
            key={route.id}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold text-foreground">
              <span>{route.origin_name}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{route.dest_name}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Salió el{" "}
              {new Date(route.departure_time).toLocaleDateString("es-MX", {
                day: "numeric", month: "long", year: "numeric",
              })}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/dashboard/businesses/${businessId}/routes/new?repeat=${route.id}`}
                className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                Repetir viaje
              </Link>
              <button
                type="button"
                onClick={() => restaurar(route)}
                disabled={restaurando === route.id || enElTope}
                title={enElTope ? "Llegaste al límite de rutas activas" : undefined}
                className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                {restaurando === route.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                )}
                Restaurar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
