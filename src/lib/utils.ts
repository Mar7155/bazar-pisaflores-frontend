import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Schedule } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─────────────────────────────────────────────────────────────────────────────
// HORARIOS
// ─────────────────────────────────────────────────────────────────────────────

/** Convierte "HH:MM" o "HH:MM:SS" a minutos desde medianoche */
function timeToMinutes(t: string): number {
  const [hh, mm] = t.split(":").map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

/** Recorta "HH:MM:SS" a "HH:MM" para mostrarlo */
export function formatTime(t: string | null | undefined): string {
  if (!t) return "";
  return t.slice(0, 5);
}

/**
 * Indica si el negocio está abierto **en este momento**.
 *
 * Compara la hora actual contra `opens_at`/`closes_at` del día en curso y
 * contempla cierres pasada la medianoche (p. ej. 20:00 → 02:00).
 *
 * Día de semana: 0 = Domingo … 6 = Sábado (igual que Date.getDay()).
 *
 * Esta es la única implementación del cálculo. Antes había una correcta en
 * `app/map/page.tsx` y dos versiones que solo miraban `is_closed`, por lo que
 * un negocio aparecía "Abierto ahora" a cualquier hora del día.
 */
export function isOpenNow(
  schedules: Schedule[] | undefined | null,
  now: Date = new Date()
): boolean {
  if (!schedules || schedules.length === 0) return false;

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todaySchedule = schedules.find(s => s.day_of_week === now.getDay());
  if (!todaySchedule || todaySchedule.is_closed) return false;
  if (!todaySchedule.opens_at || !todaySchedule.closes_at) return false;

  const opens  = timeToMinutes(todaySchedule.opens_at);
  const closes = timeToMinutes(todaySchedule.closes_at);

  // Cierre pasada la medianoche
  if (closes <= opens) return nowMin >= opens || nowMin < closes;
  return nowMin >= opens && nowMin < closes;
}

/** Devuelve el horario del día actual, si existe */
export function getTodaySchedule(
  schedules: Schedule[] | undefined | null,
  now: Date = new Date()
): Schedule | undefined {
  return schedules?.find(s => s.day_of_week === now.getDay());
}

/** Nombres de día en orden Lunes→Domingo con su `day_of_week` correspondiente */
export const WEEK_DAYS: { label: string; dayOfWeek: number }[] = [
  { label: "Lunes",     dayOfWeek: 1 },
  { label: "Martes",    dayOfWeek: 2 },
  { label: "Miércoles", dayOfWeek: 3 },
  { label: "Jueves",    dayOfWeek: 4 },
  { label: "Viernes",   dayOfWeek: 5 },
  { label: "Sábado",    dayOfWeek: 6 },
  { label: "Domingo",   dayOfWeek: 0 },
];

// ─────────────────────────────────────────────────────────────────────────────
// FORMATO
// ─────────────────────────────────────────────────────────────────────────────

const priceFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Formatea un precio en pesos mexicanos: 180 → "$180", 22.5 → "$22.50".
 * Acepta string porque la API puede devolver NUMERIC como texto.
 */
export function formatPrice(price: number | string | null | undefined): string {
  const value = typeof price === "string" ? Number(price) : price;
  if (value == null || Number.isNaN(value)) return "—";
  return priceFormatter.format(value);
}

/** Formatea la fecha de expiración de una oferta de forma legible y relativa */
export function formatExpiry(expiresAt: string): string {
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  // Hoy: solo la hora. Esta semana: día + hora. Más lejos: fecha completa.
  if (diffHours < 0) return "Expirada";
  if (date.toDateString() === now.toDateString()) {
    return `Hoy ${date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`;
  }
  if (diffHours < 24 * 7) {
    return date.toLocaleString("es-MX", {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return date.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

const CDN = process.env.NEXT_PUBLIC_CLOUDFRONT_URL ?? "";

export function getImageUrl(s3Key: string | undefined | null, size: "sm" | "md" | "lg" = "md"): string {
  if (!s3Key) return "/placeholder.jpg";
  const key = s3Key.replace("processed/md/", `processed/${size}/`);
  if (!CDN) return `/placeholder.jpg`; // fallback si CDN no esta configurado
  const baseUrl = CDN.startsWith("http") ? CDN : `https://${CDN}`;
  return `${baseUrl}/${key}`;
}

export function getBusinessImageUrl(url: string, size: "sm" | "md" | "lg" = "md"): string {
  if (!url) return "/placeholder.jpg";
  const key = url.replace("processed/md/", `processed/${size}/`);
  if (!CDN) return `/placeholder.jpg`; // fallback si CDN no esta configurado
  const baseUrl = CDN.startsWith("http") ? CDN : `https://${CDN}`;
  return `${baseUrl}/${key}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// WHATSAPP LINK BUILDER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Construye un enlace de WhatsApp con un mensaje predeterminado estructurado.
 *
 * @param phone       - Número de teléfono (con o sin formato, se limpian los no numéricos)
 * @param businessName - Nombre del negocio para personalizar el saludo
 * @param productName  - (opcional) Nombre del producto — activa el mensaje transaccional
 * @param price        - (opcional) Precio del producto en MXN
 * @returns URL completa de wa.me con el mensaje codificado como URI
 */
export function getWhatsAppLink(
  phone: string | null | undefined,
  businessName: string,
  productName?: string,
  price?: number,
  isTravel?: boolean,
  date?: string,
): string {
  // Retornar vacío si no hay teléfono — el caller decide si renderiza el botón
  if (!phone) return "";

  // Eliminar todo lo que no sea dígito (espacios, guiones, paréntesis, +)
  const cleanPhone = phone.replace(/\D/g, "");

  let message: string;

  if (productName !== undefined && price !== undefined) {
    // Mensaje transaccional de producto
    message =
      `¡Hola, ${businessName}! Estoy interesado en el producto "${productName}" ` +
      `que vi en Bazar Pisaflores con precio de $${price}. ` +
      `¿Tienen disponibilidad y cuentan con servicio a domicilio?`;
  } 
  else if (isTravel && date !== undefined ) {
    message =
      `¡Hola, ${businessName}!, vi tu ruta en Bazar Pisaflores.` +
      `¿Aún tienes lugares disponibles o espacio para paqueteria el dia ${date}? `;
  }
  else {
    // Mensaje general de negocio
    message =
      `Hola, buenas tardes. Encontré su negocio "${businessName}" en Bazar Pisaflores. ` +
      `Me interesa conocer más sobre sus servicios/productos. ` +
      `¿Cuál es su horario de atención hoy?`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Enlace a un producto visto fuera de su negocio.
 *
 * No hay página propia de producto: el producto vive dentro del catálogo de su
 * negocio. Así que una tarjeta de producto lleva al negocio **con la búsqueda
 * ya aplicada**, y la persona aterriza en el catálogo filtrado a ese producto
 * en vez de tener que localizarlo entre los demás.
 *
 * El ancla `#catalogo` salta la portada y las ofertas del negocio, que en
 * móvil ocupan una pantalla entera antes del catálogo.
 *
 * Dentro del propio negocio no se usa: ahí la tarjeta abre el detalle.
 */
export function getProductLink(businessId: string, productName: string): string {
  const q = productName.trim();
  if (!q) return `/businesses/${businessId}`;
  return `/businesses/${businessId}?q=${encodeURIComponent(q)}#catalogo`;
}

/**
 * Minutos a una duracion legible: "3 h 30 min", "45 min", "2 h".
 *
 * "210 min" obliga a dividir mentalmente para saber si el viaje cabe en la
 * tarde. Las horas se leen de un vistazo.
 */
export function formatDuration(minutes: number | null | undefined): string | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return null;
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}
