import * as React from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface RenderArgs {
  /** Para el atributo id del control */
  id: string;
  /** Lista de ids para aria-describedby, ya resuelta */
  describedBy: string | undefined;
  /** true cuando hay error; va en aria-invalid */
  invalid: boolean;
}

interface FormFieldProps {
  id: string;
  label: string;
  /** Qué debe escribir la persona. Se muestra ANTES del control, a propósito. */
  description?: React.ReactNode;
  error?: string;
  /** Marca el campo como obligatorio de forma visible y accesible. */
  required?: boolean;
  /** Texto a la derecha de la etiqueta, p. ej. un contador de caracteres. */
  hint?: React.ReactNode;
  className?: string;
  children: (args: RenderArgs) => React.ReactNode;
}

/**
 * FormField — etiqueta, descripción, control y error, con el ARIA ya cableado.
 *
 * Dos decisiones deliberadas:
 *
 * 1. **La descripción va antes del control.** Quien usa lector de pantalla o
 *    fuente grande necesita saber qué escribir *antes* de escribir, no después
 *    de equivocarse. Puesta debajo, se lee cuando ya es tarde.
 *
 * 2. **El error nunca se comunica solo con color.** Lleva icono y texto, y se
 *    anuncia con `role="alert"`.
 *
 * El control se recibe como función para poder pasarle `id`, `aria-describedby`
 * y `aria-invalid` sin recurrir a cloneElement, que se rompe en silencio.
 */
export function FormField({
  id, label, description, error, required, hint, className, children,
}: FormFieldProps) {
  const descId = description ? `${id}-desc` : undefined;
  const errId = error ? `${id}-error` : undefined;
  const describedBy = [descId, errId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <label htmlFor={id} className="text-sm font-bold text-foreground">
          {label}
          {required && (
            <span className="ml-1 text-destructive" aria-hidden="true">*</span>
          )}
          {required && <span className="sr-only"> (obligatorio)</span>}
        </label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>

      {description && (
        <p id={descId} className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}

      {children({ id, describedBy, invalid: !!error })}

      {error && (
        <p
          id={errId}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-bold text-destructive"
        >
          <CircleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
