"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}

/** Duración de la transición de tema, alineada con globals.css */
const THEME_TRANSITION_MS = 300;

/**
 * useThemeToggle — alterna claro/oscuro animando solo ese cambio.
 *
 * Añade la clase `.theme-transition` al <html> mientras dura el cambio y la
 * retira después. Así el fundido de colores ocurre al cambiar de tema y no en
 * cada hover de la aplicación, que es lo que pasaba cuando la transición
 * estaba aplicada permanentemente a `*`.
 *
 * Devuelve también `mounted` para que el consumidor evite el desajuste de
 * hidratación al pintar el icono del tema.
 */
/** No hay nada a qué suscribirse: el valor solo cambia entre servidor y cliente */
const subscribeNoop = () => () => {};

export function useThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // `true` solo tras la hidratación. useSyncExternalStore evita el efecto con
  // setState que provocaba un render en cascada.
  const mounted = React.useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const toggleTheme = React.useCallback(() => {
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!prefersReducedMotion) {
      root.classList.add("theme-transition");
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        root.classList.remove("theme-transition");
      }, THEME_TRANSITION_MS);
    }

    setTheme((resolvedTheme ?? theme) === "dark" ? "light" : "dark");
  }, [resolvedTheme, theme, setTheme]);

  return { theme: resolvedTheme ?? theme, mounted, toggleTheme };
}
