"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, MessageCircle, ShoppingBag, Loader2, X } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Carousel, CarouselContent, CarouselItem,
  CarouselNext, CarouselPrevious,
} from "@/components/ui/carousel";
import { getImageUrl, getWhatsAppLink, formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

interface ProductCatalogProps {
  products: Product[];
  businessPhone: string | null | undefined;
  businessName: string;
  /** Término de búsqueda vigente, leído de ?q= por el Server Component padre */
  query?: string;
  /** Total de productos que coinciden con la búsqueda, para el contador */
  total?: number;
}

/**
 * ProductCatalog — catálogo del perfil público con buscador.
 *
 * La búsqueda se resuelve en el servidor: el input escribe `?q=` en la URL y el
 * padre vuelve a pedir el catálogo con ese filtro. Antes se filtraba en memoria
 * sobre la página actual de 10 productos, así que un producto de la página 2
 * aparecía como "sin resultados".
 */
export function ProductCatalog({
  products,
  businessPhone,
  businessName,
  query = "",
  total,
}: ProductCatalogProps) {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [inputValue, setInputValue] = useState(query);
  // Evita disparar la navegación en el primer render con el valor que ya viene de la URL
  const isFirstRender = useRef(true);

  // Si la URL cambia por fuera (atrás/adelante) se reajusta el input durante el
  // render, que es el patrón recomendado para estado derivado: hacerlo en un
  // efecto provoca un render en cascada.
  const [syncedQuery, setSyncedQuery] = useState(query);
  if (query !== syncedQuery) {
    setSyncedQuery(query);
    setInputValue(query);
  }

  // Debounce: escribe ?q= en la URL y resetea la paginación del catálogo
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (inputValue === query) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (inputValue.trim()) params.set("q", inputValue.trim());
      else                   params.delete("q");
      params.delete("prodPage");

      startTransition(() => {
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [inputValue, query, pathname, router, searchParams]);

  const clearSearch = () => setInputValue("");

  return (
    <>
      {/* Encabezado del catálogo + buscador */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <ShoppingBag className="h-6 w-6 text-primary" aria-hidden="true" />
            Catálogo
          </h2>
          {typeof total === "number" && total > 0 && (
            <p className="text-sm text-muted-foreground">
              {query
                ? `${total} resultado${total !== 1 ? "s" : ""} para "${query}"`
                : `${total} producto${total !== 1 ? "s" : ""}`}
            </p>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="catalog-search" className="sr-only">
            Buscar en el catálogo de {businessName}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Buscar en el menú..."
            className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-9 text-sm outline-none transition-colors focus:border-primary"
          />
          {isPending ? (
            <Loader2
              className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
          ) : inputValue ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Estado vacío */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 py-12 text-center text-muted-foreground">
          {query ? (
            <>
              <p>Sin resultados para &ldquo;{query}&rdquo;</p>
              <button
                type="button"
                onClick={clearSearch}
                className="mt-2 text-sm font-semibold text-primary underline underline-offset-2"
              >
                Ver todo el catálogo
              </button>
            </>
          ) : (
            "Aún no hay productos disponibles."
          )}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 ${
            isPending ? "opacity-60" : ""
          }`}
        >
          {products.map((prod) => {
            const coverKey =
              prod.images?.find(img => img.is_cover)?.s3_key ?? prod.images?.[0]?.s3_key;
            const waLink = getWhatsAppLink(businessPhone, businessName, prod.name, prod.price);

            return (
              <Dialog key={prod.id}>
                {/*
                  El disparador es un <button>: antes era un <div>, así que el
                  modal no se podía abrir con teclado ni lo anunciaba un lector
                  de pantalla.
                */}
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border bg-card text-left transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-muted">
                      <Image
                        src={getImageUrl(coverKey, "md")}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                      {!prod.is_available && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70">
                          <span className="rotate-[-10deg] rounded bg-destructive px-3 py-1 font-bold text-destructive-foreground shadow-lg">
                            Agotado
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="mb-1 font-bold leading-snug text-foreground">
                        {prod.name}
                      </h3>
                      {prod.description && (
                        <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                          {prod.description}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-2">
                        <span className="text-xl font-black text-foreground">
                          {formatPrice(prod.price)}
                        </span>
                        <span className="rounded-md bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
                          Ver detalles
                        </span>
                      </div>
                    </div>
                  </button>
                </DialogTrigger>

                {/* Modal de detalle del producto */}
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">{prod.name}</DialogTitle>
                    <DialogDescription>
                      {prod.description || `Producto de ${businessName}.`}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="mt-4 flex w-full justify-center px-10">
                    <Carousel className="w-full">
                      <CarouselContent>
                        {!prod.images || prod.images.length === 0 ? (
                          <CarouselItem>
                            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border/50 bg-muted sm:h-64">
                              <Image
                                src="/placeholder.jpg"
                                alt="Producto sin fotografía"
                                fill
                                className="object-cover opacity-50 grayscale"
                              />
                            </div>
                          </CarouselItem>
                        ) : (
                          prod.images.map((img, idx) => (
                            <CarouselItem key={img.id}>
                              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border/50 bg-muted sm:h-64">
                                <Image
                                  src={getImageUrl(img.s3_key, "md")}
                                  alt={`${prod.name} — vista ${idx + 1}`}
                                  fill
                                  className="object-cover"
                                  sizes="400px"
                                />
                              </div>
                            </CarouselItem>
                          ))
                        )}
                      </CarouselContent>
                      {prod.images && prod.images.length > 1 && (
                        <>
                          <CarouselPrevious className="left-[-2rem] border-muted-foreground/30 hover:bg-muted" />
                          <CarouselNext className="right-[-2rem] border-muted-foreground/30 hover:bg-muted" />
                        </>
                      )}
                    </Carousel>
                  </div>

                  <div className="mt-6 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-sm text-muted-foreground">Precio</span>
                      <span className="text-3xl font-black text-foreground">
                        {formatPrice(prod.price)}
                      </span>
                    </div>
                    {!prod.is_available && (
                      <span className="rounded-md bg-destructive/10 px-3 py-1 text-sm font-bold text-destructive">
                        Agotado
                      </span>
                    )}
                  </div>

                  {waLink && (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#25D366] p-3 text-center font-bold text-black transition-colors hover:bg-[#1ebe5d]"
                    >
                      <MessageCircle className="h-5 w-5" aria-hidden="true" />
                      Pedir por WhatsApp
                    </a>
                  )}
                </DialogContent>
              </Dialog>
            );
          })}
        </div>
      )}
    </>
  );
}
