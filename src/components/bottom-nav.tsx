"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Map as MapIcon, Route, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/",            label: "Inicio",  icon: Home },
  { href: "/search",      label: "Buscar",  icon: Search },
  { href: "/map",         label: "Mapa",    icon: MapIcon },
  { href: "/travels",     label: "Viajes",  icon: Route },
  { href: "/dashboard",   label: "Cuenta",  icon: User },
];

/**
 * BottomNav — navegación primaria en móvil.
 *
 * Sustituye al menú hamburguesa, que escondía todos los destinos detrás de una
 * pulsación. Cada pestaña lleva icono *y* texto: un icono solo es adivinanza
 * para quien no reconoce el pictograma, y el texto es lo que permite llegar al
 * destino sin equivocarse.
 *
 * Se oculta en el panel del dueño, que tiene su propia navegación, y a partir
 * de `lg`, donde la navbar superior ya muestra todos los enlaces.
 */
export function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/auth")) {
    return null;
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
    >
      <ul className="flex items-stretch">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[3.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-xs transition-colors",
                  active
                    ? "font-bold text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn("h-6 w-6 shrink-0", active && "stroke-[2.5]")}
                  aria-hidden="true"
                />
                <span className="leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
