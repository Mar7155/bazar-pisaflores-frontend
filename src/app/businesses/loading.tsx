import { Store } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton del directorio. Refleja la estructura real de BusinessCard: portada,
 * título de dos líneas, dirección y pie con el enlace al perfil. La versión
 * anterior reservaba una altura fija de 180px que la tarjeta ya no usa.
 */
export default function BusinessesLoading() {
  return (
    <div className="container mx-auto flex max-w-7xl flex-1 animate-fade-in flex-col gap-8 px-4 py-8 opacity-0">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Store className="h-8 w-8 text-muted-foreground/30" aria-hidden="true" />
            <Skeleton className="min-h-10 w-56 rounded-md" />
          </div>
          <Skeleton className="h-6 w-72 rounded-md" />
        </div>
        <Skeleton className="min-h-12 w-full rounded-lg md:w-80" />
      </div>

      {/* Fila de filtros por categoría */}
      <div className="flex items-center gap-2">
        <Skeleton className="min-h-10 w-20 rounded-lg" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="hidden min-h-10 w-24 rounded-lg sm:block" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-xl border bg-card shadow"
          >
            <Skeleton className="aspect-[3/4] rounded-none" />
            <div className="flex flex-col gap-2 p-4 md:p-5">
              <Skeleton className="h-6 w-3/4 rounded-md" />
              <Skeleton className="h-4 w-1/2 rounded-md" />
              <Skeleton className="mt-3 h-5 w-24 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
