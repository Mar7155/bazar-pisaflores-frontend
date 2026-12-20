import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, Search, Store, Package, Flame, Tag,
} from "lucide-react";
import {
  getBusinesses, getFlashOffers, getCategories, getGlobalProducts,
  type GlobalProduct,
} from "@/lib/api";
import type { Category, FlashOffer } from "@/types";
import { BusinessCard } from "@/components/business-card";
import { getImageUrl, formatPrice, formatExpiry, getProductLink } from "@/lib/utils";

/** Cuántos elementos muestra cada sección de la portada. */
const CUANTOS = { negocios: 5, productos: 10, ofertas: 5 } as const;

export default async function Home() {
  // Todo en paralelo: la portada no debe esperar cuatro viajes en fila.
  const [negociosRes, productosRes, ofertasRes, categorias] = await Promise.all([
    getBusinesses({ limit: CUANTOS.negocios }),
    getGlobalProducts({ limit: CUANTOS.productos }),
    getFlashOffers({ limit: CUANTOS.ofertas }),
    getCategories(),
  ]);

  const negocios  = negociosRes.data;
  const productos = productosRes.data;
  const ofertas   = ofertasRes.data;

  return (
    <div className="flex w-full flex-col">
      <Inicio />
      <Negocios items={negocios} total={negociosRes.total} />
      <Categorias items={categorias} />
      <Productos items={productos} total={productosRes.total} />
      <Ofertas items={ofertas} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Encabezado de sección. Un solo patrón para las cuatro: título a la
   izquierda, enlace de "ver todo" a la derecha, siempre en el mismo sitio.
   ───────────────────────────────────────────────────────────────────────── */
function Encabezado({
  icono: Icono, titulo, bajada, href, verTodo,
}: {
  icono: typeof Store;
  titulo: string;
  bajada: string;
  href?: string;
  verTodo?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
          <Icono className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          {titulo}
        </h2>
        <p className="mt-1 text-base text-muted-foreground">{bajada}</p>
      </div>
      {href && verTodo && (
        <Link
          href={href}
          className="flex min-h-12 items-center gap-1.5 rounded-md px-3 text-base font-bold text-primary hover:underline"
        >
          {verTodo}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function Vacio({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-6 py-10 text-center text-base text-muted-foreground">
      {children}
    </p>
  );
}

/* ── 1. Inicio ──────────────────────────────────────────────────────────── */
function Inicio() {
  return (
    <section className="w-full bg-gradient-to-b from-primary/10 to-background px-4 py-14 md:py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight md:text-5xl">
          Todo Pisaflores,
          <br />
          <span className="text-primary">en un solo lugar</span>
        </h1>
        <p className="max-w-lg text-lg text-muted-foreground">
          Encuentra negocios, productos y viajes del pueblo. Sin apps, sin registro.
        </p>

        {/* La búsqueda es la acción principal de la portada, así que va aquí
            y no escondida en la barra superior. */}
        <form action="/search" className="relative w-full max-w-lg">
          <label htmlFor="busqueda-inicio" className="sr-only">
            Buscar negocios y productos
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="busqueda-inicio"
            name="q"
            type="search"
            placeholder="Pizza, tortillería, pintura…"
            className="min-h-14 w-full rounded-lg border border-input bg-card pl-12 pr-28 text-base shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 flex min-h-11 -translate-y-1/2 items-center rounded-md bg-primary px-4 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Buscar
          </button>
        </form>
      </div>
    </section>
  );
}

/* ── 2. Negocios ────────────────────────────────────────────────────────── */
function Negocios({ items, total }: { items: Awaited<ReturnType<typeof getBusinesses>>["data"]; total: number }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10">
      <Encabezado
        icono={Store}
        titulo="Negocios"
        bajada={total > 0 ? `${total} negocios abiertos al público` : "El directorio del pueblo"}
        href="/businesses"
        verTodo="Ver todos"
      />
      {items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((b) => (
            <li key={b.id}>
              <BusinessCard business={b} />
            </li>
          ))}
        </ul>
      ) : (
        <Vacio>Todavía no hay negocios publicados.</Vacio>
      )}
    </section>
  );
}

/* ── 3. Buscar por categoría ────────────────────────────────────────────── */
function Categorias({ items }: { items: Category[] }) {
  // Las que tienen negocios van primero: una categoría vacía es un callejón
  // sin salida, y no debe competir por la atención con las que sí llevan
  // a algún sitio. Pero se muestran todas, como pediste.
  const ordenadas = [...items].sort((a, b) => {
    const ca = a.business_count ?? 0, cb = b.business_count ?? 0;
    if ((ca > 0) !== (cb > 0)) return cb - ca;
    return a.name.localeCompare(b.name, "es");
  });

  return (
    <section className="w-full border-y border-border bg-muted/40 px-4 py-10">
      <div className="mx-auto w-full max-w-6xl">
        <Encabezado
          icono={Tag}
          titulo="Buscar por categoría"
          bajada={`Las ${items.length} categorías del directorio`}
        />
        {ordenadas.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {ordenadas.map((c) => {
              const n = c.business_count ?? 0;
              const vacia = n === 0;
              return (
                <li key={c.id}>
                  <Link
                    href={`/businesses?category=${c.id}`}
                    className={
                      "flex min-h-14 items-center justify-between gap-2 rounded-lg border bg-card px-4 transition-colors " +
                      (vacia
                        ? "border-border text-muted-foreground hover:bg-muted"
                        : "border-border hover:border-primary hover:bg-secondary")
                    }
                  >
                    <span className="truncate text-base font-bold">{c.name}</span>
                    {/* El conteo evita que alguien entre a una categoría vacía */}
                    <span
                      className={
                        "shrink-0 rounded-md px-2 py-0.5 text-xs font-bold " +
                        (vacia ? "bg-muted text-muted-foreground" : "bg-secondary text-secondary-foreground")
                      }
                    >
                      {n}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Vacio>Aún no hay categorías.</Vacio>
        )}
      </div>
    </section>
  );
}

/* ── 4. Productos ───────────────────────────────────────────────────────── */
function Productos({ items, total }: { items: GlobalProduct[]; total: number }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10">
      <Encabezado
        icono={Package}
        titulo="Productos"
        bajada={total > 0 ? `${total} productos a la venta en el pueblo` : "Lo que venden los negocios"}
        href="/products"
        verTodo="Ver todos"
      />
      {items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((p) => (
            <li key={p.id}>
              <Link
                href={getProductLink(p.business_id, p.name)}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                  {p.cover_image ? (
                    <Image
                      src={getImageUrl(p.cover_image, "md")}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 50vw, 300px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center">
                      <Package className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" />
                    </span>
                  )}
                  {!p.is_available && (
                    <span className="absolute inset-0 flex items-center justify-center bg-background/70">
                      <span className="rounded-md bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground">
                        Agotado
                      </span>
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                  <p className="line-clamp-2 text-sm font-bold leading-snug">{p.name}</p>
                  <p className="font-display text-lg font-bold text-primary">
                    {formatPrice(p.price)}
                  </p>
                  <p className="mt-auto flex items-center gap-1 truncate pt-0.5 text-xs text-muted-foreground">
                    <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {p.business_name}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vacio>Todavía no hay productos publicados.</Vacio>
      )}
    </section>
  );
}

/* ── 5. Ofertas ─────────────────────────────────────────────────────────── */
function Ofertas({ items }: { items: FlashOffer[] }) {
  return (
    <section className="w-full border-t border-border bg-muted/40 px-4 py-10">
      <div className="mx-auto w-full max-w-6xl">
        <Encabezado
          icono={Flame}
          titulo="Ofertas"
          bajada="Promociones con fecha de caducidad"
          href="/flash-offers"
          verTodo="Ver todas"
        />
        {items.length > 0 ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/businesses/${o.business_id}`}
                  className="flex h-full flex-col gap-2 rounded-lg border border-border bg-card p-4 transition-colors hover:border-accent"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-lg font-bold leading-snug">{o.title}</p>
                    {o.discount_pct ? (
                      <span className="shrink-0 rounded-md bg-accent px-2 py-1 text-sm font-bold text-accent-foreground">
                        −{o.discount_pct}%
                      </span>
                    ) : null}
                  </div>
                  {o.description && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">{o.description}</p>
                  )}
                  <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {o.businessName ?? "Negocio"}
                    </span>
                    <span className="font-bold text-accent">{formatExpiry(o.expires_at)}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio>No hay ofertas activas ahora mismo. Vuelve a mirar en unos días.</Vacio>
        )}
      </div>
    </section>
  );
}
