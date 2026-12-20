import Link from "next/link";
import { Clock, Store, ArrowRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCategories, getFlashOffers } from "@/lib/api";
import { PaginationBar } from "@/components/pagination-bar";
import { CategoryFilter } from "@/components/search-filters";
import { formatExpiry } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;

export const metadata = {
  title: "Ofertas Relámpago | Bazar Pisaflores",
  description: "Aprovecha descuentos únicos con tiempo límite en Pisaflores.",
};

function buildPageUrl(currentCategory: string, page: number): string {
  const params = new URLSearchParams();
  if (currentCategory !== "all") params.set("category", currentCategory);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/flash-offers${qs ? `?${qs}` : ""}`;
}

export default async function FlashOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedParams = await searchParams;
  const currentCategory = typeof resolvedParams.category === 'string' ? resolvedParams.category : "all";
  const currentPage = typeof resolvedParams.page === 'string' ? Math.max(1, parseInt(resolvedParams.page, 10) || 1) : 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  const [categories, offersResponse] = await Promise.all([
    getCategories(),
    getFlashOffers({ categoryId: currentCategory, limit: ITEMS_PER_PAGE, offset }),
  ]);

  const activeOffersList = offersResponse.data.filter(o => o.is_active && new Date(o.expires_at) > new Date());
  const totalPages = Math.max(1, Math.ceil(offersResponse.total / ITEMS_PER_PAGE));

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl flex flex-col gap-8 flex-1">
      <div className="flex flex-col gap-4 text-center items-center justify-center py-6 md:py-10 bg-accent/5 rounded-3xl border border-accent/20">
        <div className="p-4 bg-accent/10 rounded-full animate-pulse">
          <Flame className="w-12 h-12 text-accent" />
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-foreground drop-shadow-sm">
          Ofertas <span className="text-accent">Relámpago</span>
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl max-w-2xl px-4">
          Caza las mejores promociones antes de que se agoten. Los descuentos tienen tiempo limitado.
        </p>
      </div>

      <CategoryFilter
        categories={categories}
        currentCategory={currentCategory}
        basePath="/flash-offers"
        labelStyle="tag"
        allLabel="Todas"
      />

      {activeOffersList.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center gap-4 bg-muted/10 rounded-2xl border border-dashed border-border">
          <Flame className="w-12 h-12 text-muted-foreground/30" />
          <h2 className="text-xl font-bold">Sin ofertas por el momento</h2>
          <p className="text-muted-foreground text-sm max-w-md">
            No encontramos promociones activas en esta categoría. Vuelve más tarde o explora otras categorías.
          </p>
          <Button variant="outline" asChild className="mt-2">
            <Link href="/flash-offers">Ver Todas las Ofertas</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {activeOffersList.map((offer) => (
            // El badge de descuento ahora se ancla a la propia tarjeta: antes
            // colgaba de un contenedor vacío de altura cero.
            <Card
              key={offer.id}
              className="relative flex flex-col overflow-hidden border-accent/20 p-0 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
            >
              {offer.discount_pct ? (
                <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-lg bg-destructive px-3 py-1.5 text-sm font-black text-destructive-foreground shadow-lg">
                  <Flame className="h-4 w-4" aria-hidden="true" /> -{offer.discount_pct}%
                </div>
              ) : null}

              <div className="flex flex-1 flex-col gap-2 p-4 md:p-5">
                <span className="flex w-fit items-center gap-1 rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                  <Flame className="h-3 w-3" aria-hidden="true" /> Tiempo limitado
                </span>

                <h3 className="line-clamp-2 pr-16 text-lg font-bold leading-tight">
                  {offer.title}
                </h3>

                {offer.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {offer.description}
                  </p>
                )}

                {offer.business && (
                  <p className="flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground">
                    <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {offer.business.name}
                  </p>
                )}

                <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-4 text-xs font-bold text-muted-foreground">
                  <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
                  Expira: {formatExpiry(offer.expires_at)}
                </div>

                <Button
                  asChild
                  className="mt-3 w-full gap-2 bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                >
                  <Link href={`/businesses/${offer.business_id}`} className="after:absolute after:inset-0">
                    Ver en tienda <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        buildUrl={(page) => buildPageUrl(currentCategory, page)}
      />
    </div>
  );
}
