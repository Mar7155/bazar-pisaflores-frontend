"use client";

import { Store, MapPin, Eye, Edit } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Business } from "@/types";

interface BusinessDashboardCardProps {
  business: Business;
}

export function BusinessDashboardCard({ business }: BusinessDashboardCardProps) {
  return (
    <div key={business.id} className="border border-border p-6 rounded-2xl flex flex-col gap-4 bg-card shadow-sm hover:border-primary/50 transition-colors group relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
      <div className="flex items-start justify-between">
        <div className="bg-primary/20 p-3 rounded-xl text-primary font-bold">
          <Store className="w-6 h-6" />
        </div>
        <span
          className={`rounded px-2 py-1 text-xs font-bold ${
            business.is_active
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
          }`}
        >
          {business.is_active ? "Publicado" : "Pausado"}
        </span>
      </div>

      <div>
        <h2 className="text-xl font-bold group-hover:text-primary transition-colors">{business.name}</h2>
        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
          <MapPin className="w-4 h-4" /> {business.address || "Sin dirección"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-auto pt-4 border-t border-border/50">
        {/* Indicador de coordenadas */}
        {business.latitude && business.longitude ? (
          <span className="col-span-2 text-xs text-primary font-medium flex items-center gap-1">
            <MapPin className="w-3 h-3" /> Ubicado en el mapa
          </span>
        ) : (
          <span className="col-span-2 text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3 h-3" /> Sin ubicación en mapa
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 mt-2">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1 font-bold min-h-12 rounded-xl" asChild>
            <Link href={`/dashboard/businesses/${business.id}`}>
              <Edit className="w-4 h-4 mr-2" /> Administrar
            </Link>
          </Button>
          <Button variant="secondary" size="sm" className="h-10 w-10 p-0 rounded-xl shrink-0" asChild title="Ver perfil público">
            <Link href={`/businesses/${business.id}`} target="_blank">
              <Eye className="w-4 h-4" />
            </Link>
          </Button>
        </div>

        {/* Botón de ubicación en mapa */}
        <Button
          variant="outline"
          size="sm"
          className="w-full min-h-10 rounded-xl font-semibold text-primary border-primary/30 hover:bg-primary/5 hover:border-primary gap-1.5"
          asChild
        >
          <Link href={`/dashboard/businesses/${business.id}/map`}>
            <MapPin className="w-3.5 h-3.5" />
            {business.latitude && business.longitude ? "Actualizar ubicación" : "Colocar en mapa"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
