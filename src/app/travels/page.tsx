"use client";

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Route, Users, Package, MapPin, Flag,
  Loader2, Clock, Phone, ChevronDown,
} from "lucide-react";

import { getTravelRoutes, type TravelRoute } from "@/lib/api";
import {
  RouteSearch, EMPTY_FILTERS, countActiveFilters,
  type RouteFilters,
} from "@/components/travels/route-search";
import { RouteCard } from "@/components/travels/route-card";
import { MAP_CENTER, MAP_DEFAULT_ZOOM } from "@/lib/map-config";
import {
  Map, MapControls, MapMarker, MarkerContent, MarkerPopup, MapRoute,
} from "@/components/ui/map";
import { getWhatsAppLink, formatDuration } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

type RouteCoords = [number, number][];

/**
 * Extrae coordenadas [lng, lat][] del campo waypoints (JSONB).
 * El backend guarda la geometría OSRM como { geojson: [[lng, lat], ...] }.
 * Si no hay geometría válida, retorna null para no crashear MapLibre.
 */
function extractRouteCoords(waypoints: Record<string, unknown>): RouteCoords | null {
  if (!waypoints || typeof waypoints !== "object") return null;

  const geojson = waypoints.geojson;
  if (!Array.isArray(geojson) || geojson.length < 2) return null;

  // Validar que cada elemento sea un par numérico [lng, lat]
  const coords = geojson as unknown[];
  const valid = coords.every(
    c => Array.isArray(c) && c.length >= 2 && typeof c[0] === "number" && typeof c[1] === "number"
  );
  if (!valid) return null;

  return coords as RouteCoords;
}

// ─────────────────────────────────────────────────────────────────────────────
// POPUP DE RUTA
// ─────────────────────────────────────────────────────────────────────────────

function RoutePopupContent({ route }: { route: TravelRoute }) {
  const departure = (() => {
    try {
      return format(new Date(route.departure_time), "EEE d MMM · HH:mm 'h'", { locale: es });
    } catch {
      return route.departure_time;
    }
  })();

  return (
    <div className="w-60 flex flex-col gap-2.5 p-2">
      {/* Origen → Destino */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
          <MapPin className="w-3.5 h-3.5 text-green-500 shrink-0" />
          <span className="truncate">{route.origin_name}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
          <Flag className="w-3.5 h-3.5 text-red-500 shrink-0" />
          <span className="truncate">{route.dest_name}</span>
        </div>
      </div>

      <div className="border-t border-border" />

      {/* Fecha de salida */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span className="capitalize">{departure}</span>
      </div>

      {/* Asientos */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Users className="w-3.5 h-3.5 shrink-0" />
        <span>
          {route.available_seats > 0
            ? `${route.available_seats} lugar${route.available_seats !== 1 ? "es" : ""} disponible${route.available_seats !== 1 ? "s" : ""}`
            : "Sin lugares disponibles"}
        </span>
      </div>

      {/* Badge paquetería */}
      {route.accepts_packages && (
        <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded-lg px-2 py-1.5">
          <Package className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold text-primary">
            Acepta Paquetería
          </span>
        </div>
      )}

      {/* Duración estimada */}
      {route.estimated_duration && (
        <div className="text-xs text-muted-foreground">
          ~{formatDuration(route.estimated_duration)} de trayecto
        </div>
      )}

      {/* CTA */}
      <Link
        href={getWhatsAppLink(route.phone, route.businessName || "", undefined, undefined, true, departure)}
        target="_blank"
        className="mt-1 w-full flex items-center justify-center gap-1.5 bg-primary text-foreground hover:bg-primary/90 text-xs font-bold py-2 rounded-lg transition-colors"
      >
        <Phone className="w-3.5 h-3.5" /> Contactar Conductor
      </Link>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PIN DE ORIGEN (verde)
// ─────────────────────────────────────────────────────────────────────────────

function OriginPin({ route }: { route: TravelRoute }) {
  return (
    <MapMarker longitude={route.origin_lng} latitude={route.origin_lat}>
      <MarkerContent>
        <div className="flex flex-col items-center cursor-pointer group">
          <div className="w-6 h-6 rounded-full bg-green-500 border-2 border-white shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <MapPin className="w-3 h-3 text-white fill-white" />
          </div>
          <div className="w-0.5 h-2 bg-green-500/60" />
        </div>
      </MarkerContent>
      <MarkerPopup closeButton className="p-0 overflow-hidden">
        <RoutePopupContent route={route} />
      </MarkerPopup>
    </MapMarker>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PIN DE DESTINO (rojo oscuro)
// ─────────────────────────────────────────────────────────────────────────────

function DestinationPin({ route }: { route: TravelRoute }) {
  return (
    <MapMarker longitude={route.dest_lng} latitude={route.dest_lat}>
      <MarkerContent>
        <div className="flex flex-col items-center cursor-pointer group">
          <div className="w-6 h-6 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <Flag className="w-3 h-3 text-white fill-white" />
          </div>
          <div className="w-0.5 h-2 bg-red-600/60" />
        </div>
      </MarkerContent>
      <MarkerPopup closeButton className="p-0 overflow-hidden">
        <RoutePopupContent route={route} />
      </MarkerPopup>
    </MapMarker>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PIN DE PARADAS (Azul)
// ─────────────────────────────────────────────────────────────────────────────

function StopPin({ lng, lat }: { lng: number; lat:number }) {
  return (
    <MapMarker longitude={lng} latitude={lat}>
      <MarkerContent>
        <div className="flex flex-col items-center cursor-pointer group">
          <div className="w-6 h-6 rounded-full bg-blue-500 border-2 border-white shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <MapPin className="w-3 h-3 text-white fill-white" />
          </div>
          <div className="w-0.5 h-2 bg-green-500/60" />
        </div>
      </MarkerContent>
    </MapMarker>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// FILTRADO
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Recorte que el backend no puede hacer.
 *
 * `GET /travel-routes` filtra por origen, destino, paquetería y `min_seats`,
 * pero su parámetro `date` es solo un límite INFERIOR. Para acotar "hoy" o
 * "mañana" a un único día, y para la franja horaria, el recorte superior se
 * aplica aquí sobre el conjunto ya reducido por el servidor.
 */
function applyLocalFilters(routes: TravelRoute[], f: RouteFilters): TravelRoute[] {
  if (f.day === "any" && f.time === "any") return routes;

  const now = new Date();
  const startOfDay = (offsetDays: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offsetDays);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  return routes.filter((r) => {
    const d = new Date(r.departure_time);
    if (Number.isNaN(d.getTime())) return false;

    if (f.day !== "any") {
      const from = startOfDay(f.day === "today" ? 0 : 1);
      const to = startOfDay(f.day === "today" ? 1 : 2);
      if (d < from || d >= to) return false;
    }

    if (f.time !== "any") {
      const h = d.getHours();
      if (f.time === "morning"   && h >= 12) return false;
      if (f.time === "afternoon" && (h < 12 || h >= 18)) return false;
      if (f.time === "evening"   && h < 18) return false;
    }

    return true;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

export default function TravelsPage() {
  const [filters, setFilters]     = useState<RouteFilters>(EMPTY_FILTERS);
  const [showMap, setShowMap]     = useState(false);
  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  // Cuando varios hacen el mismo trayecto, las lineas se tapan entre si. Con
  // una seleccionada, las demas se atenuan y se ve cual es cual.
  const [seleccionada, setSeleccionada] = useState<string | null>(null);

  // Lo que el servidor sí sabe filtrar. La clave incluye cada filtro remoto,
  // así que TanStack vuelve a pedir solo cuando uno de ellos cambia — y los
  // resultados anteriores se cachean al volver atrás.
  const serverFilters = {
    origin:           filters.origin.trim()      || undefined,
    destination:      filters.destination.trim() || undefined,
    accepts_packages: filters.acceptsPackages    || undefined,
    min_seats:        filters.minSeats > 0 ? filters.minSeats : undefined,
  };

  const { data: routes = [], isPending } = useQuery({
    queryKey: ["travel-routes", serverFilters],
    queryFn:  () => getTravelRoutes({ limit: 50, ...serverFilters }).then(r => r.data),
  });

  // Catálogo de lugares para el autocompletado. Va sin filtros a propósito:
  // las sugerencias no deben vaciarse mientras la persona escribe.
  const { data: allPlaces = [] } = useQuery({
    queryKey: ["travel-places"],
    queryFn: async () => {
      const res = await getTravelRoutes({ limit: 50 });
      const names = new Set<string>();
      for (const r of res.data) {
        if (r.origin_name) names.add(r.origin_name);
        if (r.dest_name) names.add(r.dest_name);
      }
      return [...names].sort((a, b) => a.localeCompare(b, "es"));
    },
    staleTime: 5 * 60 * 1000,
  });

  const visible = useMemo(() => applyLocalFilters(routes, filters), [routes, filters]);

  const handleLocate = useCallback(
    ({ longitude, latitude }: { longitude: number; latitude: number }) =>
      setUserLocation({ lng: longitude, lat: latitude }),
    []
  );

  const focusMap = useCallback(() => {
    setShowMap(true);
    requestAnimationFrame(() =>
      document.getElementById("mapa-viajes")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }, []);

  const activeCount = countActiveFilters(filters);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-background px-4 pt-6 pb-2">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Route className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          Viajes y encomiendas
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Busca quién sale hacia donde vas, a qué hora, con cuántos lugares y si lleva paquetes.
        </p>
      </header>

      <RouteSearch
        filters={filters}
        onChange={setFilters}
        knownPlaces={allPlaces}
        resultCount={visible.length}
        isLoading={isPending}
      />

      {/* ── Mapa, plegado por defecto en móvil ──────────────────────────── */}
      <div id="mapa-viajes" className="border-b border-border">
        <button
          type="button"
          onClick={() => setShowMap((v) => !v)}
          aria-expanded={showMap}
          aria-controls="panel-mapa-viajes"
          className="flex min-h-12 w-full items-center justify-between px-4 text-base font-bold text-foreground"
        >
          <span className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
            {showMap ? "Ocultar el mapa" : "Ver los trayectos en el mapa"}
          </span>
          <ChevronDown
            className={"h-5 w-5 transition-transform " + (showMap ? "rotate-180" : "")}
            aria-hidden="true"
          />
        </button>

        {showMap && (
          <div id="panel-mapa-viajes" className="relative h-[60vh] min-h-80">
            <Map center={MAP_CENTER} zoom={MAP_DEFAULT_ZOOM - 2}>
              <MapControls showZoom showLocate showFullscreen position="bottom-right" onLocate={handleLocate} />

              {visible.map((route) => {
                const coords = extractRouteCoords(route.waypoints);
                const esta   = seleccionada === route.id;
                const hayUna = seleccionada !== null;
                return (
                  <span key={route.id}>
                    {coords && coords.length >= 2 && (
                      <MapRoute
                        id={"route-" + route.id}
                        coordinates={coords}
                        color={route.route_color || "#14593c"}
                        width={esta ? 6 : 3}
                        opacity={hayUna ? (esta ? 1 : 0.18) : 0.55}
                        onClick={() => setSeleccionada(esta ? null : route.id)}
                      />
                    )}
                    <OriginPin route={route} />
                    {Array.isArray((route.waypoints as Record<string, unknown>).stops) &&
                      ((route.waypoints as Record<string, unknown>).stops as { lat: number; lng: number }[])
                        .map((stop, i) => (
                          <StopPin key={"stop-" + route.id + "-" + i} lng={stop.lng} lat={stop.lat} />
                        ))}
                    <DestinationPin route={route} />
                  </span>
                );
              })}

              {userLocation && (
                <MapMarker longitude={userLocation.lng} latitude={userLocation.lat}>
                  <MarkerContent>
                    <div className="relative flex items-center justify-center">
                      <span className="absolute inline-flex h-5 w-5 animate-ping rounded-full bg-primary/40" />
                      <span className="relative inline-flex h-3.5 w-3.5 rounded-lg border-2 border-white bg-primary shadow-md" />
                    </div>
                  </MarkerContent>
                </MapMarker>
              )}
            </Map>
          </div>
        )}
      </div>

      {/* ── Resultados ──────────────────────────────────────────────────── */}
      <section aria-label="Viajes encontrados" className="flex flex-col gap-3 px-4 py-4">
        {isPending ? (
          <p className="flex items-center justify-center gap-2 py-12 text-base text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
            Buscando viajes…
          </p>
        ) : visible.length > 0 ? (
          <>
            {visible.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                onFocusMap={() => { setSeleccionada(route.id); focusMap(); }}
              />
            ))}
          </>
        ) : (
          /* El vacío es una invitación a actuar, no un callejón sin salida */
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-12 text-center">
            <Route className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
            <p className="text-lg font-bold">
              {filters.destination
                ? `No hay viajes a ${filters.destination} con esos filtros`
                : "Ningún viaje coincide con esos filtros"}
            </p>
            <p className="max-w-sm text-base text-muted-foreground">
              Prueba con otro día o quita algún filtro. Los viajes se publican con
              poca anticipación, así que vale la pena volver a mirar más tarde.
            </p>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="mt-1 flex min-h-12 items-center rounded-md bg-primary px-5 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Ver todos los viajes
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
