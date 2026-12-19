"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, CalendarClock, Clock, Copy, Loader2, MapPin, Package, Pencil, Archive, Users,
} from "lucide-react";
import { deleteTravelRoute, type TravelRoute } from "@/lib/api";
import { appToast } from "@/lib/toast";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

const ETIQUETA: Record<TravelRoute["status"], string> = {
  active: "Activa", completed: "Terminada", cancelled: "Cancelada", full: "Llena",
};
const ESTILO: Record<TravelRoute["status"], string> = {
  active:    "bg-secondary text-secondary-foreground",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/15 text-destructive",
  full:      "bg-accent/15 text-accent",
};

/** Dias que una ruta pasada sigue en la lista activa antes de archivarse. */
export const DIAS_DE_GRACIA = 7;

/** Cuenta las paradas guardadas, sin asumir que todas traen nombre. */
function contarParadas(route: TravelRoute): number {
  const raw = (route.waypoints as { stops?: unknown })?.stops;
  return Array.isArray(raw) ? raw.length : 0;
}

export function RouteManageCard({
  businessId, route,
}: { businessId: string; route: TravelRoute }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const paradas = contarParadas(route);

  // Una ruta cuya salida ya paso se conserva unos dias para poder repetirla.
  const salida = new Date(route.departure_time);
  const ahora = new Date();
  const yaPaso = salida < ahora;
  const borradoEl = new Date(salida.getTime() + DIAS_DE_GRACIA * 86_400_000);
  const diasRestantes = Math.max(
    0,
    Math.ceil((borradoEl.getTime() - ahora.getTime()) / 86_400_000)
  );

  const borrar = async () => {
    setBorrando(true);
    try {
      await deleteTravelRoute(businessId, route.id);
      appToast.success("Ruta archivada", {
        description: "Queda guardada para que puedas repetirla cuando quieras.",
      });
      setConfirmando(false);
      router.refresh();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "No se pudo archivar la ruta.");
    } finally {
      setBorrando(false);
    }
  };

  const base = `/dashboard/businesses/${businessId}/routes`;

  return (
    <>
      <li className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex items-start gap-2">
          <span
            className="mt-1.5 h-3 w-3 shrink-0 rounded-full border border-border/50"
            style={{ backgroundColor: route.route_color }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-base font-bold">
              <span className="truncate">{route.origin_name}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{route.dest_name}</span>
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {new Date(route.departure_time).toLocaleString("es-MX", {
                  dateStyle: "short", timeStyle: "short",
                })}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {route.available_seats} lugar{route.available_seats !== 1 ? "es" : ""}
              </span>
              {paradas > 0 && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {paradas} parada{paradas !== 1 ? "s" : ""}
                </span>
              )}
              {route.accepts_packages && (
                <span className="flex items-center gap-1 font-bold text-primary">
                  <Package className="h-3.5 w-3.5" aria-hidden="true" /> Encomiendas
                </span>
              )}
            </p>
          </div>
          <span className={"shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold " + ESTILO[route.status]}>
            {ETIQUETA[route.status]}
          </span>
        </div>

        {yaPaso && (
          <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Esta salida ya pasó.{" "}
              {diasRestantes > 0
                ? `Se archiva en ${diasRestantes} día${diasRestantes !== 1 ? "s" : ""}. No se pierde: podrás repetirla desde el archivo.`
                : "Está lista para archivarse; seguirás pudiendo repetirla."}
            </span>
          </p>
        )}

        {/* Acciones. En móvil ocupan todo el ancho: son el objetivo del dedo. */}
        <div className="grid grid-cols-3 gap-2">
          <Link
            href={`${base}/${route.id}`}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-bold transition-colors hover:bg-muted"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Editar
          </Link>
          <Link
            href={`${base}/new?repeat=${route.id}`}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-bold transition-colors hover:bg-muted"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Repetir
          </Link>
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-bold text-destructive transition-colors hover:bg-destructive/10"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            Archivar
          </button>
        </div>
      </li>

      <Dialog open={confirmando} onOpenChange={setConfirmando}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Archivar esta ruta?</DialogTitle>
            <DialogDescription>
              <strong>{route.origin_name} → {route.dest_name}</strong> del{" "}
              {new Date(route.departure_time).toLocaleString("es-MX", {
                dateStyle: "long", timeStyle: "short",
              })}
              {" "}deja de aparecer para los viajeros, pero se guarda con sus
              paradas y sus fotos. Podrás repetirla o restaurarla desde el
              archivo cuando quieras.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className="flex min-h-12 items-center justify-center rounded-lg border border-input px-4 text-base font-bold transition-colors hover:bg-muted"
            >
              Dejarla activa
            </button>
            <button
              type="button"
              onClick={borrar}
              disabled={borrando}
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-destructive px-4 text-base font-bold text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
            >
              {borrando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Sí, archivar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
