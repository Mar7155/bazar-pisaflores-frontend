"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { searchPlaces, type Place } from "@/lib/geocoding";

export interface PlaceValue {
  name: string;
  lat: number;
  lng: number;
}

interface PlacePickerProps {
  label: string;
  /** Qué escribir aquí. Va antes del campo, no después. */
  description: string;
  value: PlaceValue | null;
  onChange: (value: PlaceValue | null) => void;
  /** Activa el modo "tocar el mapa" para este campo. */
  onPickOnMap: () => void;
  /** Si este campo es el que está esperando un toque en el mapa. */
  pickingOnMap: boolean;
  /** Icono que identifica el punto, el mismo que lleva su pin en el mapa. */
  icon?: React.ReactNode;
  error?: string;
  placeholder?: string;
}

/**
 * Campo de lugar: se escribe el nombre y se elige de una lista, o se toca el
 * mapa. Las dos vías dejan el mismo dato — nombre + coordenadas — porque una
 * ruta sin nombre legible no le sirve a quien la busca, y un nombre sin
 * coordenadas no se puede dibujar.
 */
export function PlacePicker({
  label, description, value, onChange, onPickOnMap, pickingOnMap,
  icon, error, placeholder = "Escribe el nombre del lugar",
}: PlacePickerProps) {
  const id          = useId();
  const descId      = id + "-desc";
  const errorId     = id + "-error";
  const listId      = id + "-list";

  const [query,    setQuery]    = useState("");
  const [retrasada, setRetrasada] = useState("");
  // Se guarda si la persona cerró la lista, y la visibilidad se deriva. Con un
  // `abierto` sincronizado por efecto habría que empujarlo en cada cambio.
  const [cerrada,  setCerrada]  = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  // Retardo antes de consultar: Nominatim pide como máximo una petición por
  // segundo, así que no se busca en cada tecla.
  useEffect(() => {
    const t = setTimeout(() => setRetrasada(query.trim()), 600);
    return () => clearTimeout(t);
  }, [query]);

  const { data: results = [], isFetching: buscando } = useQuery({
    queryKey: ["lugares", retrasada],
    queryFn:  () => searchPlaces(retrasada),
    enabled:  retrasada.length >= 3,
    staleTime: 5 * 60_000,
  });

  const abierto = !cerrada && results.length > 0;
  const sinResultados = !cerrada && !buscando && retrasada.length >= 3 && results.length === 0;

  // Cerrar la lista al tocar fuera: en móvil ocupa media pantalla.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setCerrada(true);
    };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [abierto]);

  const elegir = (p: Place) => {
    onChange({ name: p.name, lat: p.lat, lng: p.lng });
    setQuery("");
    setRetrasada("");
    setCerrada(true);
  };

  const limpiar = () => {
    onChange(null);
    setQuery("");
    setRetrasada("");
  };

  return (
    <div className="flex flex-col gap-1.5" ref={contenedor}>
      <label htmlFor={id} className="flex items-center gap-2 text-base font-bold text-foreground">
        {icon}
        {label}
      </label>
      <p id={descId} className="text-xs text-muted-foreground">
        {description}
      </p>

      {/* Lugar ya elegido: se muestra el nombre, que es lo que verá la gente */}
      {value ? (
        <div className="flex items-center gap-2 rounded-lg border border-input bg-card p-3">
          <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-bold text-foreground">
              {value.name}
            </span>
            <span className="block text-xs text-muted-foreground">
              {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
            </span>
          </span>
          <button
            type="button"
            onClick={limpiar}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Quitar {label.toLowerCase()}</span>
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id={id}
              type="text"
              role="combobox"
              aria-expanded={abierto}
              aria-controls={listId}
              aria-describedby={error ? `${descId} ${errorId}` : descId}
              aria-invalid={error ? true : undefined}
              autoComplete="off"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCerrada(false); }}
              onFocus={() => setCerrada(false)}
              placeholder={placeholder}
              className="min-h-14 w-full rounded-lg border border-input bg-card pl-11 pr-11 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {buscando && (
              <Loader2
                className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Resultados. Se muestra el estado porque hay homónimos: Pisaflores
              existe en Hidalgo y en Veracruz. */}
          {abierto && results.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              {results.map((p, i) => (
                <li key={`${p.lat},${p.lng},${i}`} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => elegir(p)}
                    className="flex w-full min-h-14 items-center gap-2 border-b border-border px-3 text-left transition-colors last:border-0 hover:bg-muted"
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-base font-bold">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p.fullName}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {sinResultados && (
            <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              No se encontró ese lugar. Prueba con el nombre del municipio, o
              tócalo directamente en el mapa.
            </p>
          )}
        </>
      )}

      {/* Siempre disponible: hay rancherías y paradas sin nombre en el mapa */}
      <button
        type="button"
        onClick={onPickOnMap}
        aria-pressed={pickingOnMap}
        className={
          "flex min-h-12 items-center justify-center gap-2 rounded-lg border text-base font-bold transition-colors " +
          (pickingOnMap
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input bg-card text-foreground hover:bg-muted")
        }
      >
        <Crosshair className="h-5 w-5" aria-hidden="true" />
        {pickingOnMap ? "Toca el mapa para fijarlo" : "Marcarlo en el mapa"}
      </button>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-bold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
