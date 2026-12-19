"use client";

import { useState } from "react";
import Link from "next/link";
import { Store, Loader2, MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { BusinessRegistrationSchema, type BusinessRegistrationFormValues } from "@/lib/validations";
import { createBusinessAction } from "@/actions/mutations";
import { Category } from "@/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface NewBusinessFormProps {
  categories: Category[];
}

export function NewBusinessForm({ categories }: NewBusinessFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<BusinessRegistrationFormValues>({
    resolver: zodResolver(BusinessRegistrationSchema),
    defaultValues: {
      name: "",
      description: "",
      category_id: "",
      phone: "",
      address: "",
      google_maps_url: "",
    }
  });

  const onSubmit = async (data: BusinessRegistrationFormValues) => {
    setIsSubmitting(true);
    setServerError(null);
    const result = await createBusinessAction(data);
    if (result?.error) {
      setServerError(result.error);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle>Información General</CardTitle>
          <CardDescription>Lo básico para que los clientes te reconozcan instantáneamente.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <FormField
            id="name"
            label="Nombre de tu negocio"
            required
            description="Escríbelo como lo conoce la gente del pueblo. Evita abreviaturas: es lo que se busca y lo que aparece en el directorio."
            error={errors.name?.message}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                placeholder="Pizzería Don Juan"
                {...register("name")}
                className={invalid ? "border-destructive" : ""}
              />
            )}
          </FormField>

          <FormField
            id="category_id"
            label="Categoría"
            required
            description="Elige el rubro principal. Es como te filtran los clientes desde la pantalla de inicio."
            error={errors.category_id?.message}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                {...register("category_id")}
                className={`flex min-h-12 w-full rounded-md border bg-background px-3 py-2 text-base ${invalid ? "border-destructive" : "border-input"}`}
              >
                <option value="" disabled>Selecciona un rubro</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="description"
            label="Descripción breve"
            description="Qué vendes y qué te distingue. Con 2 o 3 líneas basta; aparece debajo del nombre en tu perfil."
            error={errors.description?.message}
          >
            {({ id, describedBy, invalid }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                rows={3}
                placeholder="Pizzas a la leña y pastas caseras. Entregamos a domicilio en todo el centro."
                {...register("description")}
              />
            )}
          </FormField>
        </CardContent>
      </Card>

      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle>Contacto y ubicación</CardTitle>
          <CardDescription>Cómo te encuentran y cómo te escriben tus clientes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <FormField
            id="phone"
            label="Teléfono de WhatsApp"
            description={'Con clave de país y sin el signo "+". Para México: 52 seguido de los 10 dígitos. Es el número al que te escribirán desde tu perfil.'}
            error={errors.phone?.message}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="tel"
                inputMode="numeric"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                placeholder="52 771 234 5678"
                {...register("phone")}
                className={invalid ? "border-destructive" : ""}
              />
            )}
          </FormField>

          <FormField
            id="address"
            label="Dirección"
            description="Calle, número y colonia. Máximo 100 caracteres."
            error={errors.address?.message}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                maxLength={100}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                placeholder="Calle Francia #30, Centro"
                {...register("address")}
                className={invalid ? "border-destructive" : ""}
              />
            )}
          </FormField>

          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <FormField
              id="google_maps_url"
              label="Enlace de Google Maps"
              description="Abre tu negocio en Google Maps, pulsa Compartir y pega aquí el enlace. Con esto tus clientes llegan con un toque, sin escribir la dirección."
              error={errors.google_maps_url?.message}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  id={id}
                  type="url"
                  inputMode="url"
                  aria-describedby={describedBy}
                  aria-invalid={invalid}
                  placeholder="https://maps.app.goo.gl/..."
                  {...register("google_maps_url")}
                  className={invalid ? "border-destructive" : ""}
                />
              )}
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 pb-12">
        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm font-bold text-destructive"
          >
            {serverError}
          </div>
        )}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard">Cancelar</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting} size="lg" className="px-8 shadow-md">
            {isSubmitting ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
            ) : (
              "Registrar Negocio"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
