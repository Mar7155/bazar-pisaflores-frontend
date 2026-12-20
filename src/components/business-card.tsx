import Link from "next/link";
import Image from "next/image";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Business } from "@/types";
import {
  getBusinessImageUrl,
  isOpenNow,
  getTodaySchedule,
  formatTime,
} from "@/lib/utils";

interface BusinessCardProps {
  business: Business;
}

export function BusinessCard({ business }: BusinessCardProps) {
  const isOpen        = isOpenNow(business.schedules);
  const todaySchedule = getTodaySchedule(business.schedules);
  const hasSchedule   = !!todaySchedule;

  return (
    <Card className="group relative flex h-full flex-col overflow-hidden p-0 shadow-sm transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
      <div className="relative aspect-[3/4] bg-muted">
        {business.coverImage ? (
          <>
            <Image
              src={getBusinessImageUrl(business.coverImage, "md")}
              alt=""
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
            {/* Degradado solo cuando hay foto debajo que oscurecer */}
            <div className="absolute inset-0 scrim-bottom" aria-hidden="true" />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-secondary">
            <span className="text-2xl font-black tracking-tighter text-secondary-foreground/25">
              Bazar
            </span>
          </div>
        )}

        <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center gap-1.5">
          {business.category && (
            <span className="rounded-lg bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground shadow-sm">
              {business.category.name}
            </span>
          )}
          {hasSchedule && (
            <span
              className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold text-white shadow-sm ${
                isOpen ? "bg-emerald-600" : "bg-rose-600"
              }`}
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              {isOpen ? "Abierto" : "Cerrado"}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
          {/* El enlace cubre toda la tarjeta: un solo destino, un solo tab stop */}
          <Link href={`/businesses/${business.id}`} className="after:absolute after:inset-0">
            <span className="line-clamp-2">{business.name}</span>
          </Link>
        </h3>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="line-clamp-1">
            {business.address || "Pisaflores, Hgo."}
          </span>
        </p>

        {isOpen && todaySchedule?.closes_at && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Cierra a las {formatTime(todaySchedule.closes_at)}
          </p>
        )}

        <span className="mt-auto flex items-center gap-1 pt-2 text-xs font-bold text-primary">
          Ver perfil
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Card>
  );
}
