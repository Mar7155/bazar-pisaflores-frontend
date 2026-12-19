import { Clock, MapPin, MessageCircle, Store, Flame, ImageIcon, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getBusinessById, getProductsByBusinessId } from "@/lib/api";
import {
  getImageUrl,
  getWhatsAppLink,
  isOpenNow,
  getTodaySchedule,
  formatTime,
  WEEK_DAYS,
} from "@/lib/utils";
import { notFound } from "next/navigation";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Image from "next/image";
import { FlashOfferCard } from "@/components/dashboard/flash-offer-card";
import { ProductCatalog } from "@/components/business/product-catalog";
import { PaginationBar } from "@/components/pagination-bar";
import { Button } from "@/components/ui/button";

const PRODUCTS_PER_PAGE = 10;

function buildProdPageUrl(businessId: string, prodPage: number, query: string): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (prodPage > 1) params.set("prodPage", String(prodPage));
  const qs = params.toString();
  return `/businesses/${businessId}${qs ? `?${qs}` : ""}`;
}

export default async function BusinessProfile({
  params,
  searchParams,
}: {
  params:       Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const resolved = await searchParams;

  // Paginación del catálogo — usa ?prodPage= para coexistir con otras paginaciones
  const prodPage = typeof resolved.prodPage === "string"
    ? Math.max(1, parseInt(resolved.prodPage, 10) || 1)
    : 1;
  const productOffset = (prodPage - 1) * PRODUCTS_PER_PAGE;

  // Búsqueda dentro del catálogo — se resuelve en el backend, no en el cliente,
  // para que alcance a todos los productos y no solo a la página visible
  const productQuery = typeof resolved.q === "string" ? resolved.q : "";

  // Una sola llamada al backend — sin N+1
  const [business, productsResponse] = await Promise.all([
    getBusinessById(id),
    getProductsByBusinessId(id, {
      limit:  PRODUCTS_PER_PAGE,
      offset: productOffset,
      q:      productQuery || undefined,
    }),
  ]);

  if (!business) {
    notFound();
  }

  const products      = productsResponse.data;
  const productsTotal = productsResponse.total;
  const productPages  = Math.max(1, Math.ceil(productsTotal / PRODUCTS_PER_PAGE));

  // Estado real de apertura: compara la hora actual contra el horario de hoy
  const todaySchedule = getTodaySchedule(business.schedules);
  const isOpen        = isOpenNow(business.schedules);
  const today         = new Date().getDay();
  const coverImage    = business.images?.find(img => img.is_cover);

  return (
    <section className="w-full bg-background">
      {/*
        Hero. La portada ya no lleva blur y siempre va cubierta por un degradado
        oscuro, de modo que el título se lee sobre cualquier foto sin necesidad
        de los recuadros grises que antes envolvían el texto.
      */}
      <div className="relative flex min-h-[300px] w-full flex-col justify-end overflow-hidden bg-secondary md:min-h-[380px]">
        {coverImage ? (
          <>
            <Image
              src={getImageUrl(coverImage.s3_key, "lg")}
              alt=""
              fill
              className="object-cover"
              priority
              sizes="100vw"
            />
            <div className="absolute inset-0 scrim-bottom" aria-hidden="true" />
          </>
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-primary/25 via-secondary to-accent/15"
            aria-hidden="true"
          />
        )}

        {/* Botón de retorno — fila propia, no compite con el título */}
        <div className="absolute left-4 top-4 z-20">
          <Button
            variant="secondary"
            size="sm"
            asChild
            className="gap-1.5 rounded-lg shadow-md"
          >
            <Link href="/businesses">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Directorio
            </Link>
          </Button>
        </div>

        <div className="relative z-10 w-full px-4 pb-8 pt-20 md:pb-10">
          <div className="container mx-auto flex max-w-5xl flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {business.category && (
                  <span className="rounded-lg bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-sm">
                    {business.category.name}
                  </span>
                )}
                {todaySchedule && (
                  <span
                    className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold text-white shadow-sm ${
                      isOpen ? "bg-emerald-600" : "bg-rose-600"
                    }`}
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {isOpen ? "Abierto ahora" : "Cerrado ahora"}
                  </span>
                )}
              </div>

              <h1
                className={`text-3xl font-black leading-tight md:text-5xl ${
                  coverImage ? "text-white drop-shadow-lg" : "text-foreground"
                }`}
              >
                {business.name}
              </h1>

              {business.description && (
                <p
                  className={`max-w-xl text-base font-medium md:text-lg ${
                    coverImage ? "text-white/90 drop-shadow-md" : "text-muted-foreground"
                  }`}
                >
                  {business.description}
                </p>
              )}
            </div>

            {business.phone ? (
              <Link
                href={getWhatsAppLink(business.phone, business.name)}
                target="_blank"
                rel="noreferrer"
                className="flex w-full min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#25D366] p-4 text-center font-bold text-black shadow-lg transition-all hover:bg-[#1ebe5d] hover:shadow-xl md:w-auto"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Mandar mensaje
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Info & Schedules*/}
        <div className="lg:col-span-1 flex flex-col gap-6 lg:order-1">
          {/* Info Card */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-lg mb-4 text-foreground flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" /> Información
            </h3>

            <div className="flex flex-col gap-4 text-sm font-medium">
              <div className="flex gap-3 text-muted-foreground">
                <MapPin className="w-5 h-5 shrink-0 text-accent" />
                <span>{business.address || "Dirección no registrada"}</span>
              </div>
              <div className="flex gap-3 text-muted-foreground">
                <Clock className="w-5 h-5 shrink-0 text-accent" aria-hidden="true" />
                <div className="flex flex-col w-full">
                  {todaySchedule ? (
                    <div className="flex justify-between w-full mb-1 gap-2">
                      <span
                        className={`font-bold ${
                          isOpen
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {isOpen ? "Abierto ahora" : "Cerrado ahora"}
                      </span>
                      {isOpen && todaySchedule.closes_at && (
                        <span>Cierra {formatTime(todaySchedule.closes_at)}</span>
                      )}
                      {!isOpen && !todaySchedule.is_closed && todaySchedule.opens_at && (
                        <span>Abre {formatTime(todaySchedule.opens_at)}</span>
                      )}
                    </div>
                  ) : (
                    <span className="font-semibold text-foreground">Horario no registrado</span>
                  )}

                  {business.schedules && business.schedules.length > 0 && (
                    <details className="py-2 border-t border-border mt-2">
                      <summary className="cursor-pointer font-semibold text-foreground select-none">
                        Ver todos los horarios
                      </summary>
                      <ul className="mt-2 flex flex-col gap-2 text-muted-foreground relative pl-2">
                        {WEEK_DAYS.map(({ label, dayOfWeek }) => {
                          const sch = business.schedules!.find(s => s.day_of_week === dayOfWeek);
                          return (
                            <li
                              key={dayOfWeek}
                              className={`flex justify-between gap-2 ${
                                today === dayOfWeek ? "font-bold text-foreground" : ""
                              }`}
                            >
                              <span>{label}</span>
                              <span>
                                {sch
                                  ? sch.is_closed
                                    ? "Cerrado"
                                    : `${formatTime(sch.opens_at)} – ${formatTime(sch.closes_at)}`
                                  : "Sin horario"}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Business Gallery Carousel */}
          {business.images && business.images.length > 0 && (
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b border-border/50">
                <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-primary" /> Galería
                </h3>
              </div>
              <div className="p-4">
                <Carousel className="w-full">
                  <CarouselContent>
                    {business.images.map((img, idx) => (
                      <CarouselItem key={img.id}>
                        <div className="w-full aspect-[3/4] rounded-lg overflow-hidden relative bg-muted">
                          <Image
                            src={getImageUrl(img.s3_key, 'md')}
                            alt={`${business.name} - Foto ${idx + 1}`}
                            fill
                            className="object-cover"
                            sizes="(max-width: 1024px) 100vw, 33vw"
                          />
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {business.images.length > 1 && (
                    <>
                      <CarouselPrevious className="left-2 border-white/50 bg-white/80 hover:bg-white shadow-md" />
                      <CarouselNext className="right-2 border-white/50 bg-white/80 hover:bg-white shadow-md" />
                    </>
                  )}
                </Carousel>
                <p className="text-xs text-muted-foreground text-center mt-3 font-medium">
                  {business.images.length} {business.images.length === 1 ? 'foto' : 'fotos'}
                </p>
              </div>
            </div>
          )}

          {/* Tags */}
          {/* Aun no está implementado en el backend se implementara despues
           <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
             <div className="flex flex-wrap gap-2">
               <span className="bg-muted px-3 py-1 text-xs font-semibold rounded-lg text-foreground">Envío a domicilio</span>
               <span className="bg-muted px-3 py-1 text-xs font-semibold rounded-lg text-foreground">Acepta tarjeta</span>
             </div>
           </div>
          */}
        </div>

        {/* Right Column: Catalog — order-1 en mobile para que aparezca primero */}
        <div className="lg:col-span-2 order-1 lg:order-2">

          {(() => {
            const activeOffers = (business.flash_offers || []).filter(o => o.is_active && new Date(o.expires_at) > new Date());
            if (activeOffers.length === 0) return null;
            return (
              <div className="mb-12">
                <h2 className="text-xl md:text-2xl font-black flex items-center gap-2 mb-6">
                  <div className="bg-accent/10 p-2 rounded-full"><Flame className="w-6 h-6 text-accent" /></div>
                  Súper Ofertas Especiales
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeOffers.map(offer => (
                    <FlashOfferCard key={offer.id} offer={offer} />
                  ))}
                </div>
              </div>
            );
          })()}

          <div id="catalogo" className="scroll-mt-24">
            <ProductCatalog
              products={products}
              businessPhone={business.phone}
              businessName={business.name}
              query={productQuery}
              total={productsTotal}
            />
          </div>

          {/* Paginación del catálogo — usa ?prodPage= para no colisionar con otras páginas */}
          {productPages > 1 && (
            <div className="mt-6">
              <PaginationBar
                currentPage={prodPage}
                totalPages={productPages}
                buildUrl={(page) => buildProdPageUrl(id, page, productQuery)}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

