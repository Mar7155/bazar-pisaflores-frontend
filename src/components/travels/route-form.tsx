"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Camera, Check, Circle, Clock, Flag, Loader2, MapPin, Package,
  Plus, Save, Trash2, User, Users, Banknote,
} from "lucide-react";

import { createTravelRoute, updateTravelRoute, type TravelRoute } from "@/lib/api";
import { getRouteGeometry } from "@/lib/osrm";
import { reverseGeocode } from "@/lib/geocoding";
import { appToast } from "@/lib/toast";
import { MAP_CENTER, MAP_EDITOR_ZOOM } from "@/lib/map-config";
import type MapLibreGL from "maplibre-gl";
import { Map, MapControls, MapMarker, MarkerContent, MapRoute } from "@/components/ui/map";
import { DateTimePicker } from "@/components/date-time-picker";
import { PlacePicker, type PlaceValue } from "@/components/travels/place-picker";

const COLORES = ["#14593c", "#b4471f", "#2563eb", "#7c3aed", "#db2777", "#ca8a04"];

/** Qué punto recibe el próximo toque en el mapa. */
type Objetivo = { tipo: "origen" } | { tipo: "destino" } | { tipo: "parada"; i: number } | null;

export interface RouteFormProps {
  businessId: string;
  /** Ruta existente: edita. Sin ella: crea. */
  route?: TravelRoute;
  /** Datos de otra ruta para prefabricar una nueva, editable antes de guardar. */
  repeatFrom?: TravelRoute;
}

/** Lee las paradas guardadas, tolerando las que se grabaron sin nombre. */
function leerParadas(route?: TravelRoute): PlaceValue[] {
  const raw = (route?.waypoints as { stops?: unknown })?.stops;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((s): PlaceValue[] => {
    const p = s as Record<string, unknown>;
    const lat = Number(p.lat), lng = Number(p.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    return [{ name: typeof p.name === "string" && p.name ? p.name : "Parada sin nombre", lat, lng }];
  });
}

export function RouteForm({ businessId, route, repeatFrom }: RouteFormProps) {
  const router = useRouter();
  const editando = !!route;
  const base = route ?? repeatFrom;

  // ── Puntos ────────────────────────────────────────────────────────────────
  const [origen, setOrigen] = useState<PlaceValue | null>(
    base ? { name: base.origin_name, lat: base.origin_lat, lng: base.origin_lng } : null
  );
  const [destino, setDestino] = useState<PlaceValue | null>(
    base ? { name: base.dest_name, lat: base.dest_lat, lng: base.dest_lng } : null
  );
  const [paradas, setParadas] = useState<(PlaceValue | null)[]>(() => leerParadas(base));
  const [objetivo, setObjetivo] = useState<Objetivo>(null);
  const [nombrando, setNombrando] = useState(false);

  // ── Resto del formulario ──────────────────────────────────────────────────
  // Al repetir, la fecha NO se hereda: el sentido de repetir es publicar el
  // mismo trayecto otro día, así que dejarla puesta invitaría a revivir una
  // salida ya pasada.
  const [salida, setSalida] = useState<Date | undefined>(
    editando && route ? new Date(route.departure_time) : undefined
  );
  const [lugares, setLugares] = useState(base?.available_seats ?? 4);
  const [paqueteria, setPaqueteria] = useState(base?.accepts_packages ?? false);
  const [color, setColor] = useState(base?.route_color ?? COLORES[0]);

  // Costo y transportista viven dentro de `waypoints`, que es JSONB libre. La
  // tabla no tiene columnas propias para ellos todavia; ver los pendientes.
  // Columnas propias desde la migracion 007. El normalizador de api.ts ya cubre
  // el respaldo de las rutas viejas que lo guardaban dentro de `waypoints`.
  const [costo, setCosto] = useState<string>(
    base?.fare && Number(base.fare) > 0 ? String(Number(base.fare)) : ""
  );
  const [chofer, setChofer] = useState<string>(base?.driver_name ?? "");
  const [telChofer, setTelChofer] = useState<string>(base?.driver_phone ?? "");

  const [mapa, setMapa] = useState<MapLibreGL.Map | null>(null);
  const [vista, setVista] = useState({
    center: (base ? [base.origin_lng, base.origin_lat] : MAP_CENTER) as [number, number],
    zoom: MAP_EDITOR_ZOOM, bearing: 0, pitch: 0,
  });

  const [guardando, setGuardando] = useState(false);
  const [intentado, setIntentado] = useState(false);

  const maxFecha = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d;
  }, []);

  // ── Trazo real por carretera, origen → paradas → destino ──────────────────
  // Las paradas con coordenadas en 0 son casillas recién añadidas que todavía
  // no se han fijado: pedirle a OSRM pasar por el golfo de Guinea no sirve.
  const paradasFijadas = useMemo(
    () => paradas.filter((p): p is PlaceValue => !!p),
    [paradas]
  );
  const clave = origen && destino
    ? JSON.stringify([origen, ...paradasFijadas, destino].map(p => [p.lat, p.lng]))
    : "";

  const { data: ruta, isFetching: calculando } = useQuery({
    queryKey: ["osrm", clave],
    queryFn:  () => getRouteGeometry([origen!, ...paradasFijadas, destino!]),
    enabled:  !!origen && !!destino,
    staleTime: 10 * 60_000,
  });

  const trazo = ruta?.geometry
    ? ruta.geometry.coordinates.map(c => [c[0], c[1]] as [number, number])
    : null;
  // Al editar se conserva la duración ya guardada hasta que OSRM devuelva otra.
  const minutos = ruta?.durationMinutes || base?.estimated_duration || null;

  // ── Un toque en el mapa fija el punto y pregunta su nombre ────────────────
  const tocarMapa = useCallback(async (lat: number, lng: number) => {
    if (!objetivo) return;
    const provisional: PlaceValue = { name: "Buscando nombre…", lat, lng };

    if (objetivo.tipo === "origen")  setOrigen(provisional);
    if (objetivo.tipo === "destino") setDestino(provisional);
    if (objetivo.tipo === "parada") {
      setParadas(p => p.map((x, i) => (i === objetivo.i ? provisional : x)));
    }
    setObjetivo(null);

    // Geocodificación inversa: el pin debe poder verificarse por su nombre, no
    // por sus coordenadas. Si el servicio falla se deja un nombre editable.
    setNombrando(true);
    const lugar = await reverseGeocode(lat, lng);
    setNombrando(false);
    const resuelto: PlaceValue = {
      name: lugar?.name ?? "Punto sin nombre",
      lat, lng,
    };
    if (objetivo.tipo === "origen")  setOrigen(resuelto);
    if (objetivo.tipo === "destino") setDestino(resuelto);
    if (objetivo.tipo === "parada") {
      setParadas(p => p.map((x, i) => (i === objetivo.i ? resuelto : x)));
    }
    if (!lugar) {
      appToast.error("No se pudo leer el nombre del lugar", {
        description: "El punto quedó marcado. Escribe el nombre a mano si hace falta.",
      });
    }
  }, [objetivo]);

  // El componente Map no expone onClick, pero si la instancia de MapLibre por
  // ref. Se engancha el clic nativo mientras haya un punto esperando, y se
  // suelta en cuanto deja de haberlo: sin esto, cualquier toque movería pines.
  useEffect(() => {
    if (!mapa || !objetivo) return;
    const alTocar = (e: MapLibreGL.MapMouseEvent) => {
      tocarMapa(e.lngLat.lat, e.lngLat.lng);
    };
    mapa.on("click", alTocar);
    // El cursor avisa que el mapa esta en modo "colocar"
    const lienzo = mapa.getCanvas();
    const previo = lienzo.style.cursor;
    lienzo.style.cursor = "crosshair";
    return () => {
      mapa.off("click", alTocar);
      lienzo.style.cursor = previo;
    };
  }, [mapa, objetivo, tocarMapa]);

  // Centrar en el punto recien fijado, para que no quede fuera de pantalla
  useEffect(() => {
    if (!mapa) return;
    const ultimo = destino ?? origen;
    if (ultimo) mapa.easeTo({ center: [ultimo.lng, ultimo.lat], duration: 500 });
  }, [mapa, origen, destino]);

  // ── Qué falta para poder guardar ──────────────────────────────────────────
  const faltantes = useMemo(() => {
    const f: string[] = [];
    if (!origen)  f.push("el lugar de salida");
    if (!destino) f.push("el lugar de llegada");
    if (!salida)  f.push("la fecha y hora");
    return f;
  }, [origen, destino, salida]);

  const fechaInvalida = salida ? salida <= new Date() : false;
  const puedeGuardar = faltantes.length === 0 && !fechaInvalida && !guardando;

  const guardar = async () => {
    setIntentado(true);
    if (!origen || !destino || !salida) return;
    if (fechaInvalida) return;

    setGuardando(true);
    // null y no undefined: al editar, es asi como se BORRA un costo o un
    // transportista que ya estaba guardado. undefined significaria "no tocar".
    const fare = costo.trim() === "" ? null : Number(costo);
    const driverName  = chofer.trim()    || null;
    const driverPhone = telChofer.trim() || null;
    const datos = {
      origin_name: origen.name,
      origin_lat:  origen.lat,
      origin_lng:  origen.lng,
      dest_name:   destino.name,
      dest_lat:    destino.lat,
      dest_lng:    destino.lng,
      departure_time: salida.toISOString(),
      waypoints: { stops: paradasFijadas, geojson: trazo ?? [] },
      fare,
      driver_name:  driverName,
      driver_phone: driverPhone,
      estimated_duration: minutos ?? undefined,
      available_seats: lugares,
      accepts_packages: paqueteria,
      route_color: color,
    };

    try {
      if (editando && route) {
        await updateTravelRoute(businessId, route.id, datos);
        appToast.success("Ruta actualizada", {
          description: `${origen.name} → ${destino.name}`,
        });
      } else {
        await createTravelRoute(businessId, datos);
        appToast.success("Ruta publicada", {
          description: "Ya aparece para quien busque este viaje.",
        });
      }
      router.push(`/dashboard/businesses/${businessId}`);
      router.refresh();
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "No se pudo guardar la ruta.");
    } finally {
      setGuardando(false);
    }
  };

  const esPersonalizado = !COLORES.includes(color);

  const puntos = [
    ...(origen  ? [{ ...origen,  tipo: "origen"  as const }] : []),
    ...paradasFijadas.map(p => ({ ...p, tipo: "parada" as const })),
    ...(destino ? [{ ...destino, tipo: "destino" as const }] : []),
  ];

  return (
    <div className="flex flex-col pb-40 lg:pb-8">
      <div className="flex items-center gap-2 px-4 pt-4">
        <Link
          href={`/dashboard/businesses/${businessId}`}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span className="sr-only">Volver al negocio</span>
        </Link>
        <div>
          <h1 className="font-display text-xl font-bold">
            {editando ? "Editar ruta" : repeatFrom ? "Repetir ruta" : "Nueva ruta"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {editando
              ? "Los cambios se ven al instante en el directorio."
              : repeatFrom
              ? "Copiamos el trayecto. Revísalo y ponle nueva fecha."
              : "Marca por dónde pasa el viaje y cuándo sale."}
          </p>
        </div>
      </div>

      {/* ── Mapa pegado arriba: el pin debe verse mientras se llena el formulario ── */}
      <div className="sticky top-16 z-20 mt-3 border-y border-border bg-background">
        <div className="relative h-[38vh] min-h-[220px] w-full overflow-hidden sm:h-[45vh]">
          <Map
            ref={setMapa}
            viewport={vista}
            onViewportChange={setVista}
            className="h-full w-full"
          >
            <MapControls />
            {puntos.map((p, i) => (
              <MapMarker key={`${p.tipo}-${i}-${p.lat}`} latitude={p.lat} longitude={p.lng}>
                <MarkerContent>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow"
                    style={{ background: p.tipo === "origen" ? "#14593c" : p.tipo === "destino" ? "#b4471f" : color }}
                  >
                    {p.tipo === "origen" ? "A" : p.tipo === "destino" ? "B" : i}
                  </span>
                </MarkerContent>
              </MapMarker>
            ))}
            {trazo && <MapRoute coordinates={trazo} color={color} />}
          </Map>

          {/* Instrucción sobre el mapa solo cuando el toque hace algo */}
          {objetivo && (
            <p className="absolute inset-x-3 top-3 rounded-lg bg-primary px-3 py-2 text-center text-sm font-bold text-primary-foreground shadow">
              Toca el punto exacto en el mapa
            </p>
          )}
          {(calculando || nombrando) && (
            <p className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {nombrando ? "Leyendo el nombre del lugar…" : "Trazando el camino…"}
            </p>
          )}
        </div>

        {/* Resumen del trayecto, siempre a la vista */}
        {origen && destino && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-4 py-2 text-sm">
            <span className="font-bold text-foreground">{origen.name}</span>
            <span className="text-muted-foreground">→</span>
            {paradasFijadas.length > 0 && (
              <span className="text-muted-foreground">
                {paradasFijadas.length} parada{paradasFijadas.length !== 1 ? "s" : ""} →
              </span>
            )}
            <span className="font-bold text-foreground">{destino.name}</span>
            {minutos ? (
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-4 w-4" aria-hidden="true" />
                {Math.floor(minutos / 60) > 0 && `${Math.floor(minutos / 60)} h `}
                {minutos % 60} min
              </span>
            ) : null}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-6 px-4 pt-5">
        <Paso n={1} titulo="¿De dónde sale?">
          <PlacePicker
            label="Lugar de salida"
            description="El pueblo o la terminal donde suben los pasajeros. Búscalo por nombre o tócalo en el mapa."
            icon={<Circle className="h-4 w-4 text-primary" aria-hidden="true" />}
            value={origen}
            onChange={setOrigen}
            onPickOnMap={() => setObjetivo(objetivo?.tipo === "origen" ? null : { tipo: "origen" })}
            pickingOnMap={objetivo?.tipo === "origen"}
            error={intentado && !origen ? "Falta el lugar de salida." : undefined}
          />
        </Paso>

        <Paso n={2} titulo="¿Para en el camino?" opcional>
          <p className="text-xs text-muted-foreground">
            Añade los pueblos donde recoges gente o encomiendas. El camino se
            vuelve a trazar con cada parada que agregues.
          </p>
          {/* Una parada solo tiene sentido entre dos puntos. Sin salida fijada,
              no hay "entre", y el trazo no se puede calcular. */}
          {!origen && (
            <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Primero marca el lugar de salida en el paso 1. Las paradas van
              sobre el camino, así que necesitan un punto de partida.
            </p>
          )}
          {origen && paradas.map((p, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <PlacePicker
                  label={`Parada ${i + 1}`}
                  description="Dónde se detiene antes de llegar."
                  icon={<MapPin className="h-4 w-4" style={{ color }} aria-hidden="true" />}
                  value={p}
                  onChange={(v) =>
                    setParadas(ps => (v ? ps.map((x, j) => (j === i ? v : x)) : ps.filter((_, j) => j !== i)))
                  }
                  onPickOnMap={() =>
                    setObjetivo(objetivo?.tipo === "parada" && objetivo.i === i ? null : { tipo: "parada", i })
                  }
                  pickingOnMap={objetivo?.tipo === "parada" && objetivo.i === i}
                />
              </div>
              <button
                type="button"
                onClick={() => setParadas(ps => ps.filter((_, j) => j !== i))}
                className="mb-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-input text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">Quitar parada {i + 1}</span>
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setParadas(p => [...p, null])}
            disabled={!origen}
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-dashed border-input text-base font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Añadir parada
          </button>
        </Paso>

        <Paso n={3} titulo="¿A dónde llega?">
          <PlacePicker
            label="Lugar de llegada"
            description="El destino final del viaje. Es el dato por el que más gente va a buscarte."
            icon={<Flag className="h-4 w-4 text-accent" aria-hidden="true" />}
            value={destino}
            onChange={setDestino}
            onPickOnMap={() => setObjetivo(objetivo?.tipo === "destino" ? null : { tipo: "destino" })}
            pickingOnMap={objetivo?.tipo === "destino"}
            error={intentado && !destino ? "Falta el lugar de llegada." : undefined}
          />
        </Paso>

        <Paso n={4} titulo="¿Cuándo sale?">
          <label htmlFor="salida" className="text-base font-bold">Fecha y hora de salida</label>
          <p id="salida-desc" className="text-xs text-muted-foreground">
            La hora a la que arranca. Los viajeros filtran por este dato, así que
            conviene que sea la real.
          </p>
          <DateTimePicker
            id="salida"
            aria-describedby="salida-desc"
            value={salida}
            onChange={setSalida}
            maxDate={maxFecha}
            placeholder="Elige el día y la hora"
          />
          {intentado && !salida && (
            <p role="alert" className="text-xs font-bold text-destructive">Falta la fecha de salida.</p>
          )}
          {fechaInvalida && (
            <p role="alert" className="text-xs font-bold text-destructive">
              Esa hora ya pasó. Elige una futura.
            </p>
          )}
        </Paso>

        <Paso n={5} titulo="¿Qué puedes llevar?">
          <label htmlFor="lugares" className="flex items-center gap-2 text-base font-bold">
            <Users className="h-4 w-4 text-primary" aria-hidden="true" />
            Lugares para pasajeros
          </label>
          <p id="lugares-desc" className="text-xs text-muted-foreground">
            Cuántas personas caben además del conductor. Pon 0 si solo llevas encomiendas.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLugares(n => Math.max(0, n - 1))}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-input text-xl font-bold transition-colors hover:bg-muted"
            >
              −<span className="sr-only">Quitar un lugar</span>
            </button>
            <input
              id="lugares"
              type="number"
              inputMode="numeric"
              min={0}
              max={50}
              aria-describedby="lugares-desc"
              value={lugares}
              onChange={(e) => setLugares(Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
              className="min-h-14 w-20 rounded-lg border border-input bg-card text-center text-xl font-bold text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="button"
              onClick={() => setLugares(n => Math.min(50, n + 1))}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-input text-xl font-bold transition-colors hover:bg-muted"
            >
              +<span className="sr-only">Añadir un lugar</span>
            </button>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={paqueteria}
            onClick={() => setPaqueteria(v => !v)}
            className={
              "mt-2 flex min-h-14 items-center gap-3 rounded-lg border px-3 text-left transition-colors " +
              (paqueteria ? "border-primary bg-primary/10" : "border-input bg-card hover:bg-muted")
            }
          >
            <span
              className={
                "flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 " +
                (paqueteria ? "border-primary bg-primary text-primary-foreground" : "border-input")
              }
            >
              {paqueteria && <Check className="h-4 w-4" aria-hidden="true" />}
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-base font-bold">
                <Package className="h-4 w-4" aria-hidden="true" />
                Acepto encomiendas
              </span>
              <span className="block text-xs text-muted-foreground">
                Marca esto si llevas paquetes además de pasajeros.
              </span>
            </span>
          </button>
        </Paso>

        <Paso n={6} titulo="Costo y transportista" opcional>
          <label htmlFor="costo" className="flex items-center gap-2 text-base font-bold">
            <Banknote className="h-4 w-4 text-primary" aria-hidden="true" />
            Costo por lugar
          </label>
          <p id="costo-desc" className="text-xs text-muted-foreground">
            Cuánto cobras por persona, en pesos. Déjalo vacío si prefieres
            acordarlo por WhatsApp.
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-muted-foreground">$</span>
            <input
              id="costo"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              aria-describedby="costo-desc"
              value={costo}
              onChange={(e) => setCosto(e.target.value)}
              placeholder="Sin precio fijo"
              className="min-h-14 w-40 rounded-lg border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <label htmlFor="chofer" className="mt-3 flex items-center gap-2 text-base font-bold">
            <User className="h-4 w-4 text-primary" aria-hidden="true" />
            Quién maneja
          </label>
          <p id="chofer-desc" className="text-xs text-muted-foreground">
            El nombre con el que lo conocen. Da confianza saber a quién se sube uno.
          </p>
          <input
            id="chofer"
            type="text"
            autoComplete="name"
            aria-describedby="chofer-desc"
            value={chofer}
            onChange={(e) => setChofer(e.target.value)}
            placeholder="Nombre del transportista"
            className="min-h-14 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
          />

          <label htmlFor="tel-chofer" className="mt-3 text-base font-bold">
            Teléfono del transportista
          </label>
          <p id="tel-desc" className="text-xs text-muted-foreground">
            A 10 dígitos. Si lo dejas vacío se usa el teléfono del negocio.
          </p>
          <input
            id="tel-chofer"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            aria-describedby="tel-desc"
            value={telChofer}
            onChange={(e) => setTelChofer(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="7712345678"
            className="min-h-14 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Paso>

        <Paso n={7} titulo="Color en el mapa" opcional>
          <p className="text-xs text-muted-foreground">
            Con qué color se dibuja tu ruta. Ayuda a distinguirla si tienes varias.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {COLORES.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-pressed={color === c}
                aria-label={`Color ${c}`}
                className={
                  "flex h-12 w-12 items-center justify-center rounded-lg border-2 transition-transform " +
                  (color === c ? "border-foreground scale-105" : "border-transparent")
                }
                style={{ background: c }}
              >
                {color === c && <Check className="h-5 w-5 text-white" aria-hidden="true" />}
              </button>
            ))}

            {/* Personalizado: el input nativo abre el selector del sistema, que
                en movil es el que la persona ya sabe usar. */}
            <label
              className={
                "flex h-12 cursor-pointer items-center gap-2 rounded-lg border-2 px-3 transition-colors " +
                (esPersonalizado ? "border-foreground" : "border-input hover:bg-muted")
              }
            >
              <span
                className="h-6 w-6 shrink-0 rounded border border-border"
                style={{ background: color }}
                aria-hidden="true"
              />
              <span className="text-sm font-bold">Otro color</span>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="sr-only"
              />
            </label>
          </div>

          {esPersonalizado && (
            <p className="text-xs text-muted-foreground">
              Color personalizado: <span className="font-bold text-foreground">{color}</span>
            </p>
          )}
        </Paso>

        {/*
          Al crear todavia no hay id de ruta al que colgar las fotos, asi que no
          se puede subir aqui. Decirlo es mejor que mostrar un control que
          fallaria.
        */}
        {!editando && (
          <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <Camera className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              ¿Fotos del transporte? Publica la ruta primero y podrás subirlas
              al editarla.
            </span>
          </p>
        )}
      </div>

      {/* ── Barra de guardado: dice qué falta antes de dejar intentarlo ───────── */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:px-0">
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
          {faltantes.length > 0 && (
            <p className="text-center text-xs text-muted-foreground">
              Falta {faltantes.join(", ").replace(/, ([^,]*)$/, " y $1")}.
            </p>
          )}
          <button
            type="button"
            onClick={guardar}
            disabled={!puedeGuardar}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando
              ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Guardando…</>
              : <><Save className="h-5 w-5" aria-hidden="true" /> {editando ? "Guardar cambios" : "Publicar ruta"}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Sección numerada: el número da sensación de avance en una pantalla larga. */
function Paso({
  n, titulo, opcional, children,
}: { n: number; titulo: string; opcional?: boolean; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
          {n}
        </span>
        {titulo}
        {opcional && (
          <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
            opcional
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}
