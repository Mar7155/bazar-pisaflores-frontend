import type { Metadata } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import { Figtree } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav } from "@/components/bottom-nav";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/components/query-provider";
import { SessionWatcher } from "@/components/session-watcher";
import { cn } from "@/lib/utils";

/**
 * Atkinson Hyperlegible para todo lo que se lee de corrido.
 *
 * La diseñó el Braille Institute para baja visión: diferencia 0 de O, y 1 de
 * l y de I. Solo trae Regular y Bold, lo que obliga a construir jerarquía por
 * tamaño en vez de por pesos intermedios — mejor para la legibilidad.
 */
const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-sans",
  display: "swap",
});

/** Figtree solo en títulos: geométrica y amable, sin estorbar a la lectura. */
const figtree = Figtree({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bazar Pisaflores | Directorio Local",
  description: "Descubre negocios y ofertas locales en Pisaflores.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={cn("h-full antialiased", atkinson.variable, figtree.variable)}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <QueryProvider>
            {/* Salto al contenido: primer tab stop para quien navega con teclado */}
            <a
              href="#contenido"
              className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-primary-foreground"
            >
              Saltar al contenido
            </a>

            <Navbar />
            <SessionWatcher />

            <main id="contenido" className="flex flex-1 flex-col pb-nav lg:pb-0">
              {children}
            </main>

            <SiteFooter />
            <BottomNav />
            {/* Arriba y al centro: abajo chocaba con la barra de navegacion movil y con
              la barra de guardado de los formularios. */}
            <Toaster richColors position="top-center" />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
