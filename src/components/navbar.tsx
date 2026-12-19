"use client";

import Link from "next/link";
import {
  Moon, Sun, Menu, X, LogOut, User, LayoutDashboard,
  Store, ShoppingBag, Map as MapIcon, Route, Tag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/actions/auth";
import { appToast } from "@/lib/toast";
import { NavSearchInput } from "@/components/nav-search-input";
import { useThemeToggle } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

interface NavLink {
  href: string;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  /** Las ofertas se pintan con el color de acento para destacarlas */
  accent?: boolean;
}

/** Enlaces principales. Un solo origen para escritorio y móvil. */
const NAV_LINKS: NavLink[] = [
  { href: "/businesses",   label: "Negocios",  mobileLabel: "Negocios locales",     icon: Store },
  { href: "/products",     label: "Productos", mobileLabel: "Productos locales",    icon: ShoppingBag },
  { href: "/map",          label: "Mapa",      mobileLabel: "Mapa de negocios",     icon: MapIcon },
  { href: "/travels",      label: "Viajes",    mobileLabel: "Viajes y encomiendas", icon: Route },
  { href: "/flash-offers", label: "Ofertas",   mobileLabel: "Ofertas relámpago",    icon: Tag, accent: true },
];

/** La cookie no emite eventos; se vuelve a leer en cada render del navbar */
const subscribeNoop = () => () => {};

export function Navbar() {
  const { theme, mounted, toggleTheme } = useThemeToggle();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Estado de sesión leído de la cookie `user_role`. auth_token es httpOnly y
  // no es legible por JS; user_role sí, y las server actions lo crean y lo
  // borran junto con el token. Se relee en cada render, así que un cambio de
  // ruta tras login o logout queda reflejado sin necesidad de un efecto.
  const role = useSyncExternalStore(
    subscribeNoop,
    () => getCookieValue("user_role"),
    () => null
  );
  const isAuth  = role !== null;
  const isOwner = isAuth && (role === "owner" || role === "admin");

  // Bloquear el scroll del fondo mientras el menú móvil está abierto
  useEffect(() => {
    if (!isMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isMenuOpen]);

  const handleLogout = async () => {
    setIsMenuOpen(false);
    appToast.logout();
    await logoutAction();
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const ThemeIcon = theme === "dark" ? Sun : Moon;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">

        {/* Logo */}
        <Link
          href="/"
          className="z-50 shrink-0 text-xl font-bold text-primary transition-transform hover:scale-105"
        >
          Bazar<span className="text-foreground">Pisaflores</span>
        </Link>

        {/* Enlaces de escritorio — una sola escala tipográfica */}
        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map(({ href, label, accent }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive(href)
                  ? "bg-primary/10 text-primary"
                  : accent
                    ? "text-accent hover:bg-accent/10"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
              )}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Acciones de escritorio */}
        <div className="hidden items-center gap-2 lg:flex">
          <div className="hidden xl:block">
            <NavSearchInput size="sm" placeholder="Buscar negocios..." />
          </div>

          <div className="flex items-center gap-2 border-l border-border pl-2">
            {mounted && isAuth ? (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard">
                    {isOwner ? (
                      <><LayoutDashboard className="mr-2 h-4 w-4" aria-hidden="true" /> Panel</>
                    ) : (
                      <><User className="mr-2 h-4 w-4" aria-hidden="true" /> Mi Cuenta</>
                    )}
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" /> Salir
                </Button>
              </>
            ) : mounted && !isAuth ? (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/auth/login">
                    <User className="mr-2 h-4 w-4" aria-hidden="true" /> Iniciar Sesión
                  </Link>
                </Button>
                <Button size="sm" asChild className="shadow-sm">
                  <Link href="/auth/register">Regístrate</Link>
                </Button>
              </>
            ) : (
              // Reserva el espacio mientras se resuelve el estado de sesión
              <span className="min-h-10 w-40" aria-hidden="true" />
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
            className="rounded-lg"
          >
            {mounted ? <ThemeIcon className="h-5 w-5" /> : <span className="h-5 w-5" />}
          </Button>
        </div>

        {/* Acciones móviles */}
        <div className="z-50 flex items-center gap-1 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
            className="rounded-lg"
          >
            {mounted ? <ThemeIcon className="h-5 w-5" /> : <span className="h-5 w-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Menú móvil */}
      {isMenuOpen && (
        <div
          id="mobile-menu"
          className="absolute left-0 top-16 max-h-[calc(100vh-4rem)] w-full overflow-y-auto border-b border-border bg-background p-4 shadow-lg animate-slide-up lg:hidden"
        >
          <NavSearchInput
            size="md"
            placeholder="Buscar comercios..."
            onSubmit={() => setIsMenuOpen(false)}
          />

          <div className="mt-4 flex flex-col gap-1">
            {NAV_LINKS.map(({ href, mobileLabel, icon: Icon, accent }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setIsMenuOpen(false)}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 font-semibold transition-colors",
                  isActive(href)
                    ? "bg-primary/10 text-primary"
                    : accent
                      ? "text-accent hover:bg-accent/10"
                      : "hover:bg-muted"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {mobileLabel}
              </Link>
            ))}

            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
              {mounted && (isAuth ? (
                <>
                  <Button size="lg" className="w-full justify-start font-bold" asChild>
                    <Link href="/dashboard" onClick={() => setIsMenuOpen(false)}>
                      {isOwner ? (
                        <><LayoutDashboard className="mr-2" aria-hidden="true" /> Panel de Control</>
                      ) : (
                        <><User className="mr-2" aria-hidden="true" /> Mi Cuenta</>
                      )}
                    </Link>
                  </Button>
                  <Button
                    onClick={handleLogout}
                    variant="outline"
                    size="lg"
                    className="w-full justify-start font-bold"
                  >
                    <LogOut className="mr-2" aria-hidden="true" /> Cerrar Sesión
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="lg" className="w-full justify-start font-bold" asChild>
                    <Link href="/auth/login" onClick={() => setIsMenuOpen(false)}>
                      <User className="mr-2" aria-hidden="true" /> Iniciar Sesión
                    </Link>
                  </Button>
                  <Button size="lg" className="w-full justify-start font-bold" asChild>
                    <Link href="/auth/register" onClick={() => setIsMenuOpen(false)}>
                      Regístrate gratis
                    </Link>
                  </Button>
                </>
              ))}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
