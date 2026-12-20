"use client";

import { useState, use } from "react";
import Link from "next/link";
import { Zap, Loader2, Percent } from "lucide-react";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FlashOfferRegistrationSchema, type FlashOfferRegistrationFormValues } from "@/lib/validations";
import { createFlashOfferAction } from "@/actions/mutations";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DateTimePicker } from "@/components/date-time-picker";
import BackButton from "@/components/dashboard/back-button";

export default function NewFlashOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: businessId } = use(params);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, control, formState: { errors } } =
    useForm<FlashOfferRegistrationFormValues>({
      resolver: zodResolver(FlashOfferRegistrationSchema),
      defaultValues: {
        title: "",
        description: "",
        discount_pct: "10",
        starts_at: undefined,
        expires_at: undefined,
      },
    });

  // Controladores para los campos de fecha (DateTimePicker devuelve Date)
  const { field: startsAtField } = useController({ name: "starts_at", control });
  const { field: expiresAtField } = useController({ name: "expires_at", control });

  const onSubmit = async (data: FlashOfferRegistrationFormValues) => {
    setIsSubmitting(true);
    setServerError(null);
    const result = await createFlashOfferAction(businessId, data);
    if (result?.error) {
      setServerError(result.error);
      setIsSubmitting(false);
    }
    // On success, the server action redirects automatically
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="p-3 bg-secondary/20 rounded-full text-foreground">
          <Zap className="w-8 h-8 text-yellow-500 fill-yellow-500" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-foreground tracking-tight">Oferta Relámpago</h1>
          <p className="text-muted-foreground font-medium">Atrae clientes rápidamente con descuentos por tiempo limitado.</p>
        </div>
        <BackButton businessId={businessId} />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ── Detalles ─────────────────────────────────────────────────────── */}
        <Card className="border-border shadow-sm border-t-4 border-t-yellow-500">
          <CardHeader>
            <CardTitle>Detalles de la Oferta</CardTitle>
            <CardDescription>Hazla atractiva y clara para tus compradores.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              id="title"
              label="Título de la promoción"
              required
              description="Qué ofreces y con cuánto descuento, en pocas palabras. Es lo único que se lee en la tarjeta de ofertas."
              error={errors.title?.message}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  aria-invalid={invalid}
                  placeholder="Pizza familiar a mitad de precio"
                  {...register("title")}
                  className={invalid ? "border-destructive" : ""}
                />
              )}
            </FormField>

            <FormField
              id="description"
              label="Condiciones"
              required
              description="Qué incluye y qué no: horarios, mínimo de compra, si aplica a domicilio. Escribir esto aquí te evita discusiones en el mostrador."
              error={errors.description?.message}
            >
              {({ id, describedBy, invalid }) => (
                <Textarea
                  id={id}
                  rows={3}
                  aria-describedby={describedBy}
                  aria-invalid={invalid}
                  placeholder="Válido solo para consumo en el local. No aplica con otras promociones."
                  {...register("description")}
                />
              )}
            </FormField>

            <FormField
              id="discount_pct"
              label="Porcentaje de descuento"
              description="Un número del 1 al 100. Se muestra como una insignia sobre la oferta."
              error={errors.discount_pct?.message}
            >
              {({ id, describedBy, invalid }) => (
                <div className="relative w-40">
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="100"
                    aria-describedby={describedBy}
                    aria-invalid={invalid}
                    placeholder="20"
                    {...register("discount_pct")}
                    className={"pl-9 text-lg font-bold " + (invalid ? "border-destructive" : "")}
                  />
                  <Percent className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                </div>
              )}
            </FormField>
          </CardContent>
        </Card>

        {/* ── Duración ─────────────────────────────────────────────────────── */}
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Duración</CardTitle>
            <CardDescription>Define la urgencia exacta de la promoción.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4">
            <FormField
              id="starts_at"
              label="Empieza"
              required
              className="flex-1"
              description="Desde cuándo se puede aprovechar. Puede ser hoy mismo."
              error={errors.starts_at?.message}
            >
              {({ id, describedBy, invalid }) => (
                <DateTimePicker
                  id={id}
                  aria-describedby={describedBy}
                  value={startsAtField.value}
                  onChange={startsAtField.onChange}
                  placeholder="Día y hora de inicio"
                  className={invalid ? "border-destructive" : ""}
                />
              )}
            </FormField>

            <FormField
              id="expires_at"
              label="Termina"
              required
              className="flex-1"
              description="Cuándo deja de aplicar. La cuenta regresiva que ven los clientes sale de esta fecha."
              error={errors.expires_at?.message}
            >
              {({ id, describedBy, invalid }) => (
                <DateTimePicker
                  id={id}
                  aria-describedby={describedBy}
                  value={expiresAtField.value}
                  onChange={expiresAtField.onChange}
                  placeholder="Día y hora de fin"
                  className={invalid ? "border-destructive" : ""}
                />
              )}
            </FormField>
          </CardContent>
        </Card>

        {/* ── Acciones ─────────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3 pb-12">
          {serverError && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive p-4 rounded-lg text-sm font-medium">
              {serverError}
            </div>
          )}
          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" asChild>
              <Link href={`/dashboard/businesses/${businessId}/offers`}>Cancelar</Link>
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              size="lg"
              className="px-8 shadow-md bg-yellow-500 hover:bg-yellow-600 text-yellow-950 font-bold"
            >
              {isSubmitting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Publicando...</>
              ) : (
                "Lanzar Oferta"
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
