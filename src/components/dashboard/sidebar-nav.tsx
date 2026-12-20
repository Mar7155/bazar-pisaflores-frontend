"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store, PackageOpen, LogOut, UserCircle, Map as MapIcon } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { appToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const DASHBOARD_LINKS = [
  { href: "/dashboard",              label: "Mis Negocios",    icon: Store,       exact: true },
  { href: "/dashboard/products/new", label: "Agregar Producto", icon: PackageOpen, exact: false },
] as const;

/**
 * SidebarNav — navegación del panel del owner.
 *
 * Reemplaza los dos controles muertos del layout anterior: el enlace
 * "Configuración" apuntaba a `#` y el bloque "Salir" era un div sin handler,
 * así que parecía un botón pero no cerraba la sesión.
 */
export function SidebarNav() {
  const pathname = usePathname();

  const handleLogout = async () => {
    appToast.logout();
    await logoutAction();
  };

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <>
      <nav className="flex flex-1 flex-col gap-1 px-6" aria-label="Panel de control">
        {DASHBOARD_LINKS.map(({ href, label, icon: Icon, exact }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href, exact) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition-colors",
              isActive(href, exact)
                ? "bg-primary/10 text-primary"
                : "hover:bg-muted"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        ))}

        <Link
          href="/map"
          className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition-colors hover:bg-muted"
        >
          <MapIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          Ver mapa público
        </Link>
      </nav>

      <div className="border-t border-border p-6">
        <div className="flex items-center gap-3">
          <UserCircle className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold">Mi cuenta</span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
            >
              Cerrar sesión
              <LogOut className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
