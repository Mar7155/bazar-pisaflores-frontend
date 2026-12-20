"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
   Save, Loader2, Store, Phone, MapPin,
   Settings, ChevronRight, AlertCircle, CheckCircle2
} from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
   SchedulesSchema, type SchedulesFormValues,
   BusinessRegistrationSchema, type BusinessRegistrationFormValues
} from "@/lib/validations";
import { updateBusinessAction, updateSchedulesAction } from "@/actions/mutations";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { appToast } from "@/lib/toast";
import { Business, Category } from "@/types";
import { MediaManager } from "./media-manager";
import BackButton from "./back-button";

const DAYS_ES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

interface BusinessSettingsFormProps {
   business: Business;
   categories: Category[];
   id: string;
}

export function BusinessSettingsForm({ business, categories, id }: BusinessSettingsFormProps) {
   const router = useRouter();
   const queryClient = useQueryClient();
   const [isSubmittingInfo, setIsSubmittingInfo] = useState(false);
   const [isSubmittingSchedules, setIsSubmittingSchedules] = useState(false);

   // Form 1: General Info
   const infoForm = useForm<BusinessRegistrationFormValues>({
      resolver: zodResolver(BusinessRegistrationSchema),
      defaultValues: {
         name: business.name || "",
         description: business.description || "",
         category_id: business.category_id || "",
         phone: business.phone || "",
         address: business.address || "",
         google_maps_url: business.maps_url || ""
      }
   });

   // Form 2: Schedules - Ensure no nulls are passed to the form
   const initialSchedules = (business.schedules && business.schedules.length > 0)
      ? business.schedules.map(s => ({
         day_of_week: s.day_of_week,
         opens_at: s.opens_at || "09:00",
         closes_at: s.closes_at || "18:00",
         is_closed: !!s.is_closed,
      }))
      : DAYS_ES.map((_, index) => ({
         day_of_week: index,
         opens_at: "09:00",
         closes_at: "18:00",
         is_closed: index === 0,
      }));

   const scheduleForm = useForm<SchedulesFormValues>({
      resolver: zodResolver(SchedulesSchema),
      defaultValues: { schedules: initialSchedules }
   });

   const { fields } = useFieldArray({
      control: scheduleForm.control,
      name: "schedules"
   });

   const onInfoSubmit = async (data: BusinessRegistrationFormValues) => {
      setIsSubmittingInfo(true);
      const result = await updateBusinessAction(id, data);
      if (result?.error) {
         appToast.error(result.error);
      } else {
         appToast.businessUpdated();
         queryClient.invalidateQueries({ queryKey: ["business", id] });
      }
      setIsSubmittingInfo(false);
   };

   const onSchedulesSubmit = async (data: SchedulesFormValues) => {
      setIsSubmittingSchedules(true);
      const result = await updateSchedulesAction(id, data);
      if (result?.error) {
         appToast.error(result.error);
      } else {
         appToast.scheduleSaved();
         queryClient.invalidateQueries({ queryKey: ["business", id] });
      }
      setIsSubmittingSchedules(false);
   };

   return (
      <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto pb-20 px-4">

         {/* Premium Header */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/50 pb-6">
            <div className="flex items-center gap-4">
               <div>
                  <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-2">
                     <Settings className="w-8 h-8 text-primary" />
                     Configuración
                  </h1>
                  <p className="text-muted-foreground font-medium flex items-center gap-1">
                     Administra tu negocio <ChevronRight className="w-4 h-4" /> <span className="text-primary">{infoForm.getValues("name")}</span>
                  </p>
               </div>
               <div>
                  <BackButton businessId={id} />
               </div>
            </div>
         </div>

         {/* 1. INFORMACIÓN GENERAL SECTION */}
         <section className="space-y-6">
            <div className="flex items-center gap-2 px-1">
               <div className="w-1.5 h-6 bg-primary rounded-lg" />
               <h2 className="text-xl font-bold tracking-tight">Información General</h2>
            </div>

            <Card className="border-border/60 shadow-xl shadow-primary/5 bg-background/60 backdrop-blur-sm overflow-hidden">
               <form onSubmit={infoForm.handleSubmit(onInfoSubmit)}>
                  <CardHeader className="bg-muted/30 border-b border-border/40 pb-6">
                     <div className="flex items-center justify-between">
                        <div className="space-y-1">
                           <CardTitle className="text-lg flex items-center gap-2">
                              <Store className="w-5 h-5 text-primary" /> Detalles del Perfil
                           </CardTitle>
                           <CardDescription>Actualiza el nombre, descripción y categoría de tu comercio.</CardDescription>
                        </div>
                        <Button type="submit" disabled={isSubmittingInfo} className="hidden md:flex shadow-md min-h-12 px-6">
                           {isSubmittingInfo ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                           Guardar Cambios
                        </Button>
                     </div>
                  </CardHeader>
                  <CardContent className="pt-8 space-y-6">
                     <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <FormField
                           id="name"
                           label="Nombre del negocio"
                           description="Como lo conoce la gente del pueblo. Evita abreviaturas."
                           error={infoForm.formState.errors.name?.message}
                        >
                           {({ id, describedBy, invalid }) => (
                              <Input
                                 id={id}
                                 aria-describedby={describedBy}
                                 aria-invalid={invalid}
                                 {...infoForm.register("name")}
                                 className={invalid ? "border-destructive" : ""}
                              />
                           )}
                        </FormField>

                        <FormField
                           id="category_id"
                           label="Categoría"
                           description="El rubro principal. Es como te filtran los clientes desde el inicio."
                           error={infoForm.formState.errors.category_id?.message}
                        >
                           {({ id, describedBy, invalid }) => (
                              <select
                                 id={id}
                                 aria-describedby={describedBy}
                                 aria-invalid={invalid}
                                 {...infoForm.register("category_id")}
                                 className={"flex min-h-12 w-full rounded-md border bg-background px-3 py-2 text-base " + (invalid ? "border-destructive" : "border-input")}
                              >
                                 <option value="" disabled>Selecciona una categoría</option>
                                 {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                 ))}
                              </select>
                           )}
                        </FormField>
                     </div>

                     <FormField
                        id="description"
                        label="Descripción"
                        description="Qué vendes y qué te distingue. Con 2 o 3 líneas basta; aparece debajo del nombre en tu perfil."
                        error={infoForm.formState.errors.description?.message}
                     >
                        {({ id, describedBy, invalid }) => (
                           <Textarea
                              id={id}
                              rows={3}
                              aria-describedby={describedBy}
                              aria-invalid={invalid}
                              {...infoForm.register("description")}
                              placeholder="Pizzas a la leña y pastas caseras. Entregamos a domicilio en el centro."
                           />
                        )}
                     </FormField>

                     <div className="grid grid-cols-1 gap-6 border-t border-border pt-6 md:grid-cols-2">
                        <FormField
                           id="phone"
                           label="Teléfono de WhatsApp"
                           description={'Con clave de país y sin el signo "+". Para México: 52 seguido de los 10 dígitos.'}
                           error={infoForm.formState.errors.phone?.message}
                        >
                           {({ id, describedBy, invalid }) => (
                              <Input
                                 id={id}
                                 type="tel"
                                 inputMode="numeric"
                                 aria-describedby={describedBy}
                                 aria-invalid={invalid}
                                 {...infoForm.register("phone")}
                                 placeholder="52 771 234 5678"
                                 className={invalid ? "border-destructive" : ""}
                              />
                           )}
                        </FormField>

                        <FormField
                           id="address"
                           label="Dirección"
                           description="Calle, número y colonia."
                           error={infoForm.formState.errors.address?.message}
                        >
                           {({ id, describedBy, invalid }) => (
                              <Input
                                 id={id}
                                 aria-describedby={describedBy}
                                 aria-invalid={invalid}
                                 {...infoForm.register("address")}
                                 placeholder="Calle Francia #30, Centro"
                                 className={invalid ? "border-destructive" : ""}
                              />
                           )}
                        </FormField>
                     </div>

                     <div className="rounded-lg border border-border bg-muted/40 p-4">
                        <FormField
                           id="google_maps_url"
                           label="Enlace de Google Maps"
                           description="Abre tu negocio en Google Maps, pulsa Compartir y pega aquí el enlace. Con esto tus clientes llegan con un toque."
                           error={infoForm.formState.errors.google_maps_url?.message}
                        >
                           {({ id, describedBy, invalid }) => (
                              <Input
                                 id={id}
                                 type="url"
                                 inputMode="url"
                                 aria-describedby={describedBy}
                                 aria-invalid={invalid}
                                 {...infoForm.register("google_maps_url")}
                                 placeholder="https://maps.app.goo.gl/..."
                                 className={invalid ? "border-destructive" : ""}
                              />
                           )}
                        </FormField>
                     </div>

                     <div className="md:hidden pt-4">
                        <Button type="submit" disabled={isSubmittingInfo} className="w-full h-12 text-base font-bold shadow-lg">
                           {isSubmittingInfo ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                           Guardar Cambios
                        </Button>
                     </div>
                  </CardContent>
               </form>
            </Card>
         </section>

         {/* 1.5. GALERÍA DE IMÁGENES SECTION */}
         <section className="space-y-6">
            <div className="flex items-center gap-2 px-1">
               <div className="w-1.5 h-6 bg-yellow-500 rounded-lg shadow-sm shadow-yellow-500/20" />
               <h2 className="text-xl font-bold tracking-tight">Galería de Imágenes</h2>
            </div>

            <MediaManager
               entityType="business"
               entityId={id}
               businessId={id}
               currentImages={business.images || []}
               title="Fotos del Establecimiento"
               description="Sube fotos de tu local, menú o escaparate. La imagen de portada será la que vean los clientes en el directorio."
               maxImages={5}
            />
         </section>

         {/* 2. HORARIOS DE ATENCIÓN SECTION */}
         <section className="space-y-6">
            <div className="flex items-center gap-2 px-1">
               <div className="w-1.5 h-6 bg-accent rounded-lg" />
               <h2 className="text-xl font-bold tracking-tight">Horario de Atención</h2>
            </div>

            <form onSubmit={scheduleForm.handleSubmit(onSchedulesSubmit)} className="space-y-6">
               <div className="grid grid-cols-1 gap-4">
                  {fields.map((field, index) => {
                     const isClosed = scheduleForm.watch(`schedules.${index}.is_closed`);
                     return (
                        <div
                           key={field.id}
                           className={`
                              group relative flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border transition-all duration-300
                              ${isClosed
                                 ? 'bg-muted/40 border-border/40 opacity-70 grayscale-[0.5]'
                                 : 'bg-card border-border hover:border-accent shadow-sm hover:shadow-md'
                              }
                           `}
                        >
                           <div className="flex items-center gap-4">
                              <div className="relative">
                                 <input
                                    type="checkbox"
                                    id={`is_closed_${index}`}
                                    {...scheduleForm.register(`schedules.${index}.is_closed` as const)}
                                    className="peer sr-only"
                                 />
                                 <Label
                                    htmlFor={`is_closed_${index}`}
                                    className="block w-12 h-6 bg-muted rounded-lg cursor-pointer transition-colors peer-checked:bg-red-500 after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-lg after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-6"
                                 />
                              </div>
                              <Label
                                 htmlFor={`is_closed_${index}`}
                                 className={`text-lg font-black tracking-tight cursor-pointer ${isClosed ? 'text-muted-foreground' : 'text-foreground'}`}
                              >
                                 {DAYS_ES[index]}
                              </Label>
                              {isClosed && (
                                 <span className="text-xs font-bold uppercase tracking-widest bg-red-100 text-red-600 px-2 py-0.5 rounded-lg border border-red-200">
                                    Cerrado
                                 </span>
                              )}
                           </div>

                           <input type="hidden" {...scheduleForm.register(`schedules.${index}.day_of_week` as const, { valueAsNumber: true })} value={String(index)} />

                           <div className={`flex items-center gap-3 transition-all duration-300 ${isClosed ? 'opacity-30 pointer-events-none blur-[1px]' : 'opacity-100'}`}>
                              <div className="flex flex-col gap-1">
                                 <span className="text-xs font-black uppercase text-muted-foreground tracking-tighter">Apertura</span>
                                 <Input
                                    type="time"
                                    step={60}
                                    {...scheduleForm.register(`schedules.${index}.opens_at` as const)}
                                    className="min-h-12 w-32 md:w-36 font-mono text-base border-border/60 bg-background/30 rounded-xl"
                                 />
                              </div>
                              <div className="h-0.5 w-3 bg-muted mt-5" />
                              <div className="flex flex-col gap-1">
                                 <span className="text-xs font-black uppercase text-muted-foreground tracking-tighter">Cierre</span>
                                 <Input
                                    type="time"
                                    step={60}
                                    {...scheduleForm.register(`schedules.${index}.closes_at` as const)}
                                    className="min-h-12 w-32 md:w-36 font-mono text-base border-border/60 bg-background/30 rounded-xl"
                                 />
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>

               <div className="bg-muted/50 p-6 rounded-2xl border border-dashed border-border/80 flex gap-4">
                  <div className="p-2 h-fit bg-accent/10 rounded-full text-accent shrink-0">
                     <AlertCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                     <p className="text-sm font-bold">Nota sobre horarios</p>
                     <p className="text-xs text-muted-foreground leading-relaxed">
                        Si marcas un día como <strong>Cerrado</strong>, los clientes no podrán ver horarios para ese día y tu negocio aparecerá como no disponible en el directorio. La configuración se guarda instantáneamente al presionar el botón inferior.
                     </p>
                  </div>
               </div>

               <Button
                  type="submit"
                  disabled={isSubmittingSchedules}
                  size="lg"
                  className="w-full md:w-auto h-14 md:h-12 px-10 rounded-2xl bg-accent text-accent-foreground hover:bg-accent/90 shadow-xl shadow-accent/20 font-black text-lg md:text-base tracking-tight"
               >
                  {isSubmittingSchedules ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CheckCircle2 className="mr-2 h-5 w-5" />}
                  Guardar Horarios
               </Button>
            </form>
         </section>
      </div>
   );
}
