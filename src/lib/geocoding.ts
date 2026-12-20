/**
 * Geocodificación con Nominatim (OpenStreetMap).
 *
 * Dos direcciones:
 *  - `searchPlaces`  — nombre de lugar → coordenadas. Para que el dueño escriba
 *    "Pachuca" en vez de buscar el punto a mano en el mapa.
 *  - `reverseGeocode` — coordenadas → nombre de lugar. Para confirmarle dónde
 *    acaba de dejar el pin: un pin sin nombre no se puede verificar.
 *
 * Ambas se llaman **desde el navegador**, nunca desde el servidor. El navegador
 * no deja fijar `User-Agent`, así que Nominatim identifica la app por el
 * `Referer`, que va solo. No se le manda ningún dato de la persona.
 *
 * La política de uso de Nominatim pide como máximo 1 petición por segundo. Por
 * eso `searchPlaces` está pensada para llamarse con retardo desde el input, no
 * en cada tecla, y las respuestas se guardan en memoria durante la sesión.
 */

const NOMINATIM = "https://nominatim.openstreetmap.org";

/** Acota la búsqueda a México: una ruta regional no sale del país. */
const PAIS = "mx";

export interface Place {
  /** Nombre corto y legible: "Pisaflores", "Pachuca de Soto". */
  name: string;
  /** Nombre largo con estado y país, para desempatar homónimos. */
  fullName: string;
  lat: number;
  lng: number;
}

/** Caché por sesión: la misma búsqueda no se repite contra el servicio. */
const cacheBusqueda = new Map<string, Place[]>();
const cacheInverso  = new Map<string, Place | null>();

/**
 * Saca el nombre más útil de una respuesta de Nominatim.
 *
 * Se prefiere la localidad sobre la calle: quien publica un viaje piensa en
 * "voy a Pachuca", no en la avenida exacta donde para la camioneta.
 */
function nombreDeLugar(raw: Record<string, unknown>): string {
  const a = (raw.address ?? {}) as Record<string, string>;
  return (
    a.city || a.town || a.village || a.hamlet || a.municipality ||
    a.suburb || a.neighbourhood || a.county ||
    (typeof raw.name === "string" && raw.name) ||
    a.state || "Ubicación sin nombre"
  );
}

/** Contexto corto: "Pisaflores, Hidalgo". Sin el país, que siempre es el mismo. */
function contextoDeLugar(raw: Record<string, unknown>, nombre: string): string {
  const a = (raw.address ?? {}) as Record<string, string>;
  const partes = [nombre, a.state].filter(Boolean);
  return [...new Set(partes)].join(", ");
}

/**
 * Busca lugares por nombre.
 *
 * Devuelve `[]` ante cualquier fallo: el buscador es una ayuda, y si el
 * servicio no responde el dueño todavía puede colocar el pin a mano.
 */
export async function searchPlaces(query: string, limit = 5): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const clave = q.toLowerCase() + "|" + limit;
  const enCache = cacheBusqueda.get(clave);
  if (enCache) return enCache;

  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    limit: String(limit),
    countrycodes: PAIS,
  });

  try {
    const res = await fetch(NOMINATIM + "/search?" + params.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];

    const crudo: unknown = await res.json();
    if (!Array.isArray(crudo)) return [];

    const lugares = crudo.flatMap((item): Place[] => {
      const raw = item as Record<string, unknown>;
      const lat = Number(raw.lat);
      const lng = Number(raw.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
      const name = nombreDeLugar(raw);
      return [{
        name,
        fullName: typeof raw.display_name === "string"
          ? raw.display_name.split(",").slice(0, 3).join(",").trim()
          : contextoDeLugar(raw, name),
        lat,
        lng,
      }];
    });

    cacheBusqueda.set(clave, lugares);
    return lugares;
  } catch {
    return [];
  }
}

/**
 * Nombre del lugar que hay en unas coordenadas.
 *
 * Devuelve `null` si el servicio no responde. Quien llama debe entonces dejar
 * el nombre que el dueño haya escrito, nunca borrarlo.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<Place | null> {
  // 4 decimales ≈ 11 m: suficiente para agrupar clics vecinos en una sola
  // petición y no castigar el servicio mientras alguien arrastra el pin.
  const clave = lat.toFixed(4) + "," + lng.toFixed(4);
  if (cacheInverso.has(clave)) return cacheInverso.get(clave) ?? null;

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "jsonv2",
    addressdetails: "1",
    zoom: "14", // nivel de localidad, no de calle
  });

  try {
    const res = await fetch(NOMINATIM + "/reverse?" + params.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) { cacheInverso.set(clave, null); return null; }

    const raw = await res.json() as Record<string, unknown>;
    if (raw.error) { cacheInverso.set(clave, null); return null; }

    const name = nombreDeLugar(raw);
    const lugar: Place = {
      name,
      fullName: contextoDeLugar(raw, name),
      lat,
      lng,
    };
    cacheInverso.set(clave, lugar);
    return lugar;
  } catch {
    cacheInverso.set(clave, null);
    return null;
  }
}
