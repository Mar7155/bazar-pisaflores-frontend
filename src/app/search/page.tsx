import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Store, MapPin, Package, Search as SearchIcon } from "lucide-react";
import { getBusinesses, getGlobalProducts } from "@/lib/api";
import { SearchBar } from "@/components/search-filters";
import { PaginationBar } from "@/components/pagination-bar";
import {
  getBusinessImageUrl, getImageUrl, formatPrice, isOpenNow, getProductLink,
} from "@/lib/utils";

export const metadata = {
  title: "Búsqueda | Bazar Pisaflores",
  description: "Busca productos y negocios en Pisaflores.",
};

type Tab = "negocios" | "productos";

const POR_PAGINA = 30;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q : "";
  const category = typeof p.category === "string" ? p.category : "";

  // Una página por pestaña. Con un solo ?page= compartido, pasar de la página 3
  // de productos a negocios te dejaría en una página que esa pestaña no tiene.
  const leerPagina = (v: unknown) =>
    typeof v === "string" ? Math.max(1, parseInt(v, 10) || 1) : 1;
  const bizPage  = leerPagina(p.bizPage);
  const prodPage = leerPagina(p.prodPage);

  // Las dos consultas salen juntas: el conteo de ambas pestañas debe estar
  // disponible antes de pintar, para que nadie abra una pestaña vacía sin saberlo.
  const [bizRes, prodRes] = await Promise.all([
    getBusinesses({
      query: q, category_id: category,
      limit: POR_PAGINA, offset: (bizPage - 1) * POR_PAGINA,
    }),
    getGlobalProducts({
      q, categoryId: category || undefined,
      limit: POR_PAGINA, offset: (prodPage - 1) * POR_PAGINA,
    }),
  ]);

  const businesses = bizRes.data;
  const products = prodRes.data;

  const bizPages  = Math.max(1, Math.ceil(bizRes.total  / POR_PAGINA));
  const prodPages = Math.max(1, Math.ceil(prodRes.total / POR_PAGINA));

  // La pestaña por defecto es la que tiene resultados: buscar "pizza" y caer
  // en una pestaña vacía de negocios haría parecer que no hay nada.
  // Se mira el total, no lo que cabe en esta página.
  const requested = p.tab === "productos" ? "productos" : p.tab === "negocios" ? "negocios" : null;
  const tab: Tab = requested ?? (bizRes.total === 0 && prodRes.total > 0 ? "productos" : "negocios");

  // Conserva la página de la otra pestaña: volver a ella debe devolverte donde
  // estabas, no al principio.
  const buildUrl = (t: Tab, page: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    sp.set("tab", t);
    const bp = t === "negocios"  ? page : bizPage;
    const pp = t === "productos" ? page : prodPage;
    if (bp > 1) sp.set("bizPage",  String(bp));
    if (pp > 1) sp.set("prodPage", String(pp));
    return `/search?${sp.toString()}`;
  };

  const tabHref = (t: Tab) => buildUrl(t, t === "negocios" ? bizPage : prodPage);

  // Una pagina fuera de rango se corrige en la URL, no se pinta vacia: si no,
  // los enlaces de esa pantalla arrastran el numero invalido a todas partes.
  const paginaActual = tab === "negocios" ? bizPage : prodPage;
  const paginasTab   = tab === "negocios" ? bizPages : prodPages;
  if (paginaActual > paginasTab) redirect(buildUrl(tab, paginasTab));

  const TABS: { id: Tab; label: string; count: number }[] = [
    { id: "negocios",  label: "Negocios",  count: bizRes.total },
    { id: "productos", label: "Productos", count: prodRes.total },
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold">Buscar</h1>
        <p className="mt-1 text-base text-muted-foreground">
          Un solo lugar para encontrar negocios y productos de Pisaflores.
        </p>
      </div>

      <SearchBar
        action="/search"
        defaultValue={q}
        placeholder="Pizza, tortillería, pintura…"
        hiddenFields={category ? { category } : undefined}
      />

      {/* Pestañas: el conteo va en la propia pestaña, así se ve dónde hay algo */}
      <nav aria-label="Tipo de resultado" className="flex gap-2 border-b border-border">
        {TABS.map(({ id, label, count }) => {
          const active = tab === id;
          return (
            <Link
              key={id}
              href={tabHref(id)}
              aria-current={active ? "page" : undefined}
              className={
                "flex min-h-12 items-center gap-2 border-b-2 px-4 text-base transition-colors " +
                (active
                  ? "border-primary font-bold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground")
              }
            >
              {label}
              <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
                {count}
              </span>
            </Link>
          );
        })}
      </nav>

      {tab === "negocios" ? (
        <>
        {businesses.length > 0 ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {businesses.map((biz) => {
              const open = isOpenNow(biz.schedules);
              return (
                <li key={biz.id}>
                  <Link
                    href={`/businesses/${biz.id}`}
                    className="flex gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                      {biz.coverImage ? (
                        <Image
                          src={getBusinessImageUrl(biz.coverImage, "sm")}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center">
                          <Store className="h-7 w-7 text-muted-foreground/50" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate text-lg font-bold">{biz.name}</p>
                      {biz.address && (
                        <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {biz.address}
                        </p>
                      )}
                      <span
                        className={
                          "w-fit rounded-lg px-2 py-0.5 text-xs font-bold " +
                          (open
                            ? "bg-secondary text-secondary-foreground"
                            : "bg-muted text-muted-foreground")
                        }
                      >
                        {open ? "Abierto ahora" : "Cerrado ahora"}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyResult q={q} other={prodRes.total} otherHref={tabHref("productos")} otherLabel="productos" />
        )}
        <PaginationBar
          currentPage={Math.min(bizPage, bizPages)}
          totalPages={bizPages}
          buildUrl={(page) => buildUrl("negocios", page)}
        />
        </>
      ) : (
        <>
        {products.length > 0 ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {products.map((prod) => (
            <li key={prod.id}>
              <Link
                href={getProductLink(prod.business_id, prod.name)}
                className="flex gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50"
              >
                <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                  {prod.cover_image ? (
                    <Image
                      src={getImageUrl(prod.cover_image, "sm")}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center">
                      <Package className="h-7 w-7 text-muted-foreground/50" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate text-lg font-bold">{prod.name}</p>
                  <p className="font-display text-xl font-bold text-primary">
                    {formatPrice(prod.price)}
                  </p>
                  <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {prod.business_name}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        ) : (
          <EmptyResult q={q} other={bizRes.total} otherHref={tabHref("negocios")} otherLabel="negocios" />
        )}
        <PaginationBar
          currentPage={Math.min(prodPage, prodPages)}
          totalPages={prodPages}
          buildUrl={(page) => buildUrl("productos", page)}
        />
        </>
      )}
    </div>
  );
}

/** Un vacío que ofrece la siguiente acción, no un callejón sin salida. */
function EmptyResult({
  q, other, otherHref, otherLabel,
}: {
  q: string; other: number; otherHref: string; otherLabel: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-12 text-center">
      <SearchIcon className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
      <p className="text-lg font-bold">
        {q ? `Sin resultados para "${q}"` : "Escribe qué estás buscando"}
      </p>
      {other > 0 ? (
        <>
          <p className="max-w-sm text-base text-muted-foreground">
            Pero hay {other} {otherLabel} que coinciden.
          </p>
          <Link
            href={otherHref}
            className="mt-1 flex min-h-12 items-center rounded-md bg-primary px-5 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Ver los {otherLabel}
          </Link>
        </>
      ) : (
        <>
          <p className="max-w-sm text-base text-muted-foreground">
            Revisa la ortografía o prueba con una palabra más corta.
          </p>
          <Link
            href="/businesses"
            className="mt-1 flex min-h-12 items-center rounded-md border border-input px-5 text-base font-bold text-foreground transition-colors hover:bg-muted"
          >
            Ver todo el directorio
          </Link>
        </>
      )}
    </div>
  );
}
