"use client";

import Link from "next/link";
import { format, isToday, isTomorrow } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowRight, Clock, Users, Package, Store, Phone, Info } from "lucide-react";
import { getWhatsAppLink, formatDuration } from "@/lib/utils";
import type { TravelRoute } from "@/lib/api";

/** "7:00 a. m." — la hora es el dato por el que la gente decide. */
function formatDeparture(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { time: iso, day: "" };

  const time = format(d, "h:mm a", { locale: es });
  const day = isToday(d)
    ? "Hoy"
    : isTomorrow(d)
      ? "Mañana"
      : format(d, "EEE d 'de' MMM", { locale: es });

  return { time, day };
}

export function RouteCard({
  route,
  onFocusMap,
}: {
  route: TravelRoute;
  onFocusMap?: (route: TravelRoute) => void;
}) {
  const { time, day } = formatDeparture(route.departure_time);
  const seats = route.available_seats;

  const message =
    `Hola, vi su viaje de ${route.origin_name} a ${route.dest_name} ` +
    `que sale ${day.toLowerCase()} a las ${time}. ¿Todavía tiene lugar?`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      {/* Hora de salida: el dato más grande de la tarjeta */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-display text-3xl font-bold leading-none text-primary">
          {time}
        </p>
        <p className="text-base font-bold text-foreground">{day}</p>
        {route.estimated_duration ? (
          <span className="ml-auto flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {formatDuration(route.estimated_duration)}
          </span>
        ) : null}
      </div>

      {/* Origen → destino */}
      <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-foreground">
        <span>{route.origin_name}</span>
        <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>{route.dest_name}</span>
      </p>

      {/* Capacidad: icono y texto, nunca solo color */}
      <div className="flex flex-wrap gap-2">
        <span
          className={
            seats > 0
              ? "flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground"
              : "flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground"
          }
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          {seats > 0 ? `${seats} lugar${seats !== 1 ? "es" : ""} libre${seats !== 1 ? "s" : ""}` : "Sin lugares"}
        </span>

        {route.accepts_packages && (
          <span className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-xs font-bold text-accent">
            <Package className="h-4 w-4" aria-hidden="true" />
            Acepta paquetería
          </span>
        )}
      </div>

      {route.businessName && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
          {route.businessName}
        </p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        {route.phone && (
          <a
            href={getWhatsAppLink(route.phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Phone className="h-5 w-5" aria-hidden="true" />
            Preguntar por WhatsApp
          </a>
        )}
        <Link
          href={`/travels/${route.id}`}
          className="flex min-h-12 items-center justify-center gap-2 rounded-md border border-input px-4 text-base font-bold text-foreground transition-colors hover:bg-muted"
        >
          <Info className="h-5 w-5" aria-hidden="true" />
          Ver más detalles
        </Link>
        {onFocusMap && (
          <button
            type="button"
            onClick={() => onFocusMap(route)}
            className="flex min-h-12 items-center justify-center gap-2 rounded-md border border-input px-4 text-base font-bold text-foreground transition-colors hover:bg-muted"
          >
            Ver en el mapa
          </button>
        )}
      </div>
    </article>
  );
}
