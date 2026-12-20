import Link from "next/link";
import { Store, ShoppingBag, Map as MapIcon, Route, Tag } from "lucide-react";

const EXPLORE_LINKS = [
  { href: "/businesses",   label: "Directorio de negocios", icon: Store },
  { href: "/products",     label: "Catálogo de productos",  icon: ShoppingBag },
  { href: "/flash-offers", label: "Ofertas relámpago",      icon: Tag },
];

const MAP_LINKS = [
  { href: "/map",     label: "Mapa de negocios",   icon: MapIcon },
  { href: "/travels", label: "Viajes y encomiendas", icon: Route },
];

/**
 * SiteFooter — pie de página global.
 *
 * La aplicación no tenía footer: toda página terminaba en un corte seco, sin
 * rutas secundarias ni punto de entrada para que un comercio se registre.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="container mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Link href="/" className="text-lg font-bold text-primary">
            Bazar<span className="text-foreground">Pisaflores</span>
          </Link>
          <p className="text-sm text-muted-foreground">
            El directorio de comercios de Pisaflores, Hidalgo. Encuentra lo que
            necesitas cerca de ti y contacta al negocio por WhatsApp.
          </p>
        </div>

        <nav aria-labelledby="footer-explore" className="flex flex-col gap-3">
          <h2 id="footer-explore" className="text-sm font-bold text-foreground">
            Explorar
          </h2>
          <ul className="flex flex-col gap-2">
            {EXPLORE_LINKS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-maps" className="flex flex-col gap-3">
          <h2 id="footer-maps" className="text-sm font-bold text-foreground">
            Mapas
          </h2>
          <ul className="flex flex-col gap-2">
            {MAP_LINKS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-foreground">¿Tienes un negocio?</h2>
          <p className="text-sm text-muted-foreground">
            Publica tu catálogo, tus horarios y tus ofertas sin costo.
          </p>
          <Link
            href="/auth/register"
            className="w-fit rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Registrar mi negocio
          </Link>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container mx-auto max-w-7xl px-4 py-4">
          <p className="text-xs text-muted-foreground">
            Bazar Pisaflores · Hecho para el comercio local de Pisaflores, Hidalgo.
          </p>
        </div>
      </div>
    </footer>
  );
}
