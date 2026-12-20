import Link from "next/link";
import { Store } from "lucide-react";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col bg-muted/20 md:flex-row">
      {/* Sidebar — solo escritorio. En móvil la navegación vive en el navbar
          global y en los enlaces de cada tarjeta de negocio. */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <div className="p-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold transition-transform hover:scale-105"
          >
            <Store className="h-6 w-6 text-primary" aria-hidden="true" />
            Bazar<span className="text-muted-foreground">Pisaflores</span>
          </Link>
        </div>

        <SidebarNav />
      </aside>

      {/* Área principal */}
      <main className="relative w-full flex-1">
        <div className="container relative z-10 mx-auto max-w-5xl animate-fade-in p-6 md:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}
