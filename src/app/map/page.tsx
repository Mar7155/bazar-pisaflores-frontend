"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { MapPin, ExternalLink, Clock, Map as MapIcon } from "lucide-react";
import { getBusinesses } from "@/lib/api";
import { getImageUrl, isOpenNow } from "@/lib/utils";
import { getPinColor, MAP_CENTER, MAP_DEFAULT_ZOOM, MEXICO_BOUNDS } from "@/lib/map-config";
import type { Business } from "@/types";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
  MarkerPopup,
} from "@/components/ui/map";

// El limite es el pais: ver MEXICO_BOUNDS en lib/map-config.ts

/** Desde este zoom se escriben los nombres junto al pin. */
const ZOOM_ETIQUETAS = 15;

// ── Componente: popup de un negocio ──────────────────────────────────────────

function BusinessPopupContent({ business }: { business: Business }) {
  const open = isOpenNow(business.schedules);

  // Miniatura cuadrada y pequeña, al lado del texto. Con la foto 3:4 a todo lo
  // ancho el globo medía ~500 px de alto y tapaba medio mapa.
  return (
    <div className="flex w-64 items-start gap-2.5 p-2.5">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
        <Image
          src={getImageUrl(business.coverImage, "sm")}
          alt=""
          fill
          className="object-cover"
          sizes="64px"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="line-clamp-2 text-sm font-bold leading-tight text-foreground">
          {business.name}
        </p>
        {business.category && (
          <p className="truncate text-xs text-muted-foreground">{business.category.name}</p>
        )}
        <span
          className={
            "w-fit rounded-lg px-1.5 py-0.5 text-xs font-bold " +
            (open
              ? "bg-secondary text-secondary-foreground"
              : "bg-muted text-muted-foreground")
          }
        >
          {open ? "Abierto" : "Cerrado"}
        </span>
        <Link
          href={`/businesses/${business.id}`}
          className="mt-0.5 flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
          Ver negocio
        </Link>
      </div>
    </div>
  );
}

// ── Marcador del negocio con popup ────────────────────────────────────────────

function BusinessMarker({ business, conEtiqueta }: { business: Business; conEtiqueta: boolean }) {
  if (business.latitude == null || business.longitude == null) return null;

  const color = getPinColor(business.category_id);
  // Inicial dentro del pin: identifica el negocio a cualquier zoom sin ocupar
  // espacio. El nombre completo solo aparece cuando hay sitio para escribirlo.
  const inicial = business.name.trim().charAt(0).toUpperCase();

  return (
    <MapMarker longitude={business.longitude} latitude={business.latitude}>
      <MarkerContent>
        <div className="group relative flex cursor-pointer flex-col items-center">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-black text-white shadow-lg transition-transform hover:scale-110"
            style={{ backgroundColor: color }}
          >
            {inicial || <MapPin className="h-3.5 w-3.5 fill-white text-white" aria-hidden="true" />}
          </div>
          <div className="h-2.5 w-0.5 opacity-60" style={{ backgroundColor: color }} />
          {conEtiqueta && (
            <span className="pointer-events-none max-w-28 truncate rounded bg-background/90 px-1 text-xs font-bold leading-tight text-foreground shadow-sm">
              {business.name}
            </span>
          )}
        </div>
      </MarkerContent>
      <MarkerPopup closeButton className="p-0 overflow-hidden">
        <BusinessPopupContent business={business} />
      </MarkerPopup>
    </MapMarker>
  );
}

// ── Marcador de posición del usuario (punto azul pulsante) ───────────────────

function UserLocationMarker({ lng, lat }: { lng: number; lat: number }) {
  return (
    <MapMarker longitude={lng} latitude={lat}>
      <MarkerContent>
        <div className="relative flex items-center justify-center">
          {/* Onda pulsante exterior */}
          <span className="absolute inline-flex w-5 h-5 rounded-full bg-blue-400/40 animate-ping" />
          {/* Punto central */}
          <span className="relative inline-flex w-3.5 h-3.5 rounded-lg bg-blue-500 border-2 border-white shadow-md" />
        </div>
      </MarkerContent>
    </MapMarker>
  );
}

// ── Página principal ──────────────────────────────────────────────────────────

export default function PublicMapPage() {
  const { data: response, isLoading } = useQuery({
    queryKey: ["businesses-map"],
    queryFn: () => getBusinesses({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const businesses = response?.data ?? [];
  // Solo los negocios con coordenadas válidas aparecen en el mapa
  const mappedBusinesses = businesses.filter(
    (b): b is Business & { latitude: number; longitude: number } =>
      b.latitude != null && b.longitude != null
  );

  // Estado de geolocalización del visitante — solo en memoria, nunca persiste
  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  // El zoom se sigue para decidir si caben los nombres junto a los pines.
  const [vista, setVista] = useState({
    center: MAP_CENTER, zoom: MAP_DEFAULT_ZOOM, bearing: 0, pitch: 0,
  });

  const handleLocate = useCallback(({ longitude, latitude }: { longitude: number; latitude: number }) => {
    setUserLocation({ lng: longitude, lat: latitude });
  }, []);

  // Seguimiento en tiempo real de la posición del usuario
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation({
          lng: pos.coords.longitude,
          lat: pos.coords.latitude,
        });
      },
      () => { /* Permiso denegado o error — no hacer nada */ },
      { enableHighAccuracy: true, maximumAge: 10_000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">

      {/* Header compacto */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background shrink-0">
        <div className="flex items-center gap-2">
          <MapIcon className="w-5 h-5 text-primary" />
          <h1 className="font-black text-lg">Mapa de Pisaflores</h1>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {isLoading ? (
            <span>Cargando negocios...</span>
          ) : (
            <span>{mappedBusinesses.length} negocio{mappedBusinesses.length !== 1 ? "s" : ""} en el mapa</span>
          )}
        </div>
      </div>

      {/* Mapa — ocupa el resto de la pantalla */}
      <div className="flex-1 relative">
        <Map
          viewport={vista}
          onViewportChange={setVista}
          maxBounds={MEXICO_BOUNDS}
        >
          <MapControls
            showZoom
            showLocate
            showFullscreen
            position="bottom-right"
            onLocate={handleLocate}
          />

          {/* Pins de negocios */}
          {mappedBusinesses.map(business => (
            <BusinessMarker
              key={business.id}
              business={business}
              conEtiqueta={vista.zoom >= ZOOM_ETIQUETAS}
            />
          ))}

          {/* Marcador de posición del visitante */}
          {userLocation && (
            <UserLocationMarker lng={userLocation.lng} lat={userLocation.lat} />
          )}
        </Map>

        {/* Overlay de carga */}
        {isLoading && (
          <div className="absolute inset-0 flex items-end justify-center pb-8 pointer-events-none z-10">
            <div className="bg-background/90 backdrop-blur-sm border border-border rounded-lg px-4 py-2 text-sm font-medium flex items-center gap-2 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Cargando negocios...
            </div>
          </div>
        )}

        {/* Leyenda de colores */}
        {!isLoading && mappedBusinesses.length > 0 && (
          <div className="absolute bottom-10 left-3 flex-col gap-1 bg-background/90 backdrop-blur-sm border border-border rounded-xl p-3 shadow-md z-10 max-w-[180px]">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
              Categorías
            </p>
            {mappedBusinesses
              .reduce((acc, b) => {
                // Filtrar duplicados basándonos en el category_id de forma segura
                if (b.category_id && !acc.some(c => c.catId === b.category_id)) {
                  acc.push({
                    catId: b.category_id,
                      catName: b.category?.name || "Sin categoría"
                    });
                }
                return acc;
                }, [] as { catId: string; catName: string }[])
                .map(({ catId, catName }) => (
                  <div key={catId ?? "default"} className="flex items-center gap-2">
                    <span
                    className="w-2.5 h-2.5 rounded-lg shrink-0 border border-white/50"
                    style={{ backgroundColor: getPinColor(catId) }}
                    />
                    <span className="text-xs text-foreground truncate">{catName}</span>
                  </div>
                ))
                }
          </div>
        )}
      </div>
    </div>
  );
}
