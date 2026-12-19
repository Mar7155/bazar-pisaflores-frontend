"use client";

import { useId } from "react";
import { ArrowRightLeft, MapPin, Flag, Users, Package, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Día de salida. El backend solo acepta un límite inferior, así que el
 *  recorte superior de "hoy" y "mañana" se hace en el cliente. */
export type DayFilter = "any" | "today" | "tomorrow";

/** Franja horaria. En móvil es más útil que un selector de hora exacta. */
export type TimeFilter = "any" | "morning" | "afternoon" | "evening";

export interface RouteFilters {
  origin: string;
  destination: string;
  day: DayFilter;
  time: TimeFilter;
  minSeats: number;        // 0 = sin filtro
  acceptsPackages: boolean;
}

export const EMPTY_FILTERS: RouteFilters = {
  origin: "",
  destination: "",
  day: "any",
  time: "any",
  minSeats: 0,
  acceptsPackages: false,
};

export function countActiveFilters(f: RouteFilters): number {
  return [
    f.origin.trim() !== "",
    f.destination.trim() !== "",
    f.day !== "any",
    f.time !== "any",
    f.minSeats > 0,
    f.acceptsPackages,
  ].filter(Boolean).length;
}

const DAYS: { value: DayFilter; label: string }[] = [
  { value: "any",      label: "Cualquier día" },
  { value: "today",    label: "Hoy" },
  { value: "tomorrow", label: "Mañana" },
];

const TIMES: { value: TimeFilter; label: string; hint: string }[] = [
  { value: "any",       label: "A cualquier hora", hint: "" },
  { value: "morning",   label: "Mañana",  hint: "antes de las 12" },
  { value: "afternoon", label: "Tarde",   hint: "12 a 18 h" },
  { value: "evening",   label: "Noche",   hint: "después de las 18" },
];

function Chip({
  active, onClick, children, label,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        // El estado activo se distingue por color Y por grosor de borde:
        // nunca solo por color.
        "min-h-12 shrink-0 rounded-lg px-4 text-sm transition-colors",
        active
          ? "border-2 border-primary bg-primary font-bold text-primary-foreground"
          : "border border-input bg-card font-medium text-foreground hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

export function RouteSearch({
  filters,
  onChange,
  knownPlaces,
  resultCount,
  isLoading,
}: {
  filters: RouteFilters;
  onChange: (next: RouteFilters) => void;
  knownPlaces: string[];
  resultCount: number;
  isLoading: boolean;
}) {
  const listId = useId();
  const set = <K extends keyof RouteFilters>(k: K, v: RouteFilters[K]) =>
    onChange({ ...filters, [k]: v });

  const swap = () =>
    onChange({ ...filters, origin: filters.destination, destination: filters.origin });

  const active = countActiveFilters(filters);

  return (
    <section
      aria-label="Buscar viajes"
      className="flex flex-col gap-4 border-b border-border bg-background px-4 py-4"
    >
      {/* Nombres ya registrados, para que la gente elija en vez de adivinar
          cómo se escribe cada localidad. */}
      <datalist id={listId}>
        {knownPlaces.map((p) => <option key={p} value={p} />)}
      </datalist>

      {/* ── Salida y destino ─────────────────────────────────────────────── */}
      <div className="relative flex flex-col gap-2">
        <div className="flex items-center gap-3 rounded-md border border-input bg-card px-3">
          <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="ruta-origen" className="sr-only">Lugar de salida</label>
          <input
            id="ruta-origen"
            list={listId}
            value={filters.origin}
            onChange={(e) => set("origin", e.target.value)}
            placeholder="¿De dónde sales?"
            autoComplete="off"
            className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {filters.origin && (
            <button
              type="button"
              onClick={() => set("origin", "")}
              aria-label="Borrar lugar de salida"
              className="shrink-0 rounded-sm p-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 rounded-md border border-input bg-card px-3">
          <Flag className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="ruta-destino" className="sr-only">Lugar de destino</label>
          <input
            id="ruta-destino"
            list={listId}
            value={filters.destination}
            onChange={(e) => set("destination", e.target.value)}
            placeholder="¿A dónde vas?"
            autoComplete="off"
            className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {filters.destination && (
            <button
              type="button"
              onClick={() => set("destination", "")}
              aria-label="Borrar lugar de destino"
              className="shrink-0 rounded-sm p-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={swap}
          aria-label="Intercambiar salida y destino"
          className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-input bg-card text-foreground shadow-sm transition-colors hover:bg-muted"
        >
          <ArrowRightLeft className="h-4 w-4 rotate-90" aria-hidden="true" />
        </button>
      </div>

      {/* ── Día ───────────────────────────────────────────────────────────── */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-bold text-foreground">Cuándo sales</legend>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {DAYS.map(({ value, label }) => (
            <Chip key={value} active={filters.day === value} onClick={() => set("day", value)}>
              {label}
            </Chip>
          ))}
        </div>
      </fieldset>

      {/* ── Franja horaria ────────────────────────────────────────────────── */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-bold text-foreground">A qué hora</legend>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {TIMES.map(({ value, label, hint }) => (
            <Chip
              key={value}
              active={filters.time === value}
              onClick={() => set("time", value)}
              label={hint ? `${label}, ${hint}` : label}
            >
              {label}
              {hint && (
                <span className="ml-1.5 font-normal opacity-80">{hint}</span>
              )}
            </Chip>
          ))}
        </div>
      </fieldset>

      {/* ── Espacios y paquetería ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Users className="h-4 w-4" aria-hidden="true" /> Lugares que necesitas
          </legend>
          <div className="flex gap-2">
            {[0, 1, 2, 3].map((n) => (
              <Chip
                key={n}
                active={filters.minSeats === n}
                onClick={() => set("minSeats", n)}
                label={n === 0 ? "Sin filtro de lugares" : `Al menos ${n} lugar${n > 1 ? "es" : ""}`}
              >
                {n === 0 ? "Cualquiera" : n === 3 ? "3 o más" : n}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Package className="h-4 w-4" aria-hidden="true" /> Encomiendas
          </legend>
          <Chip
            active={filters.acceptsPackages}
            onClick={() => set("acceptsPackages", !filters.acceptsPackages)}
          >
            Solo los que aceptan paquetería
          </Chip>
        </fieldset>
      </div>

      {/* ── Resumen ───────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {isLoading
            ? "Buscando viajes…"
            : resultCount === 0
              ? "Ningún viaje coincide"
              : `${resultCount} viaje${resultCount !== 1 ? "s" : ""} encontrado${resultCount !== 1 ? "s" : ""}`}
        </p>
        {active > 0 && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="min-h-12 rounded-md px-3 text-sm font-bold text-primary underline-offset-4 hover:underline"
          >
            Quitar los {active} filtros
          </button>
        )}
      </div>
    </section>
  );
}
