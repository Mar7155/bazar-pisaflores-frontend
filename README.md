# Frontend — Bazar Pisaflores

Directorio digital para negocios locales. Construido con Next.js 16, React 19, Tailwind CSS v4 y TanStack Query. Desplegado en AWS Amplify.

> Documentación verificada contra el código el 2026-12-18.

---

## Stack

| Tecnología | Versión | Uso |
|---|---|---|
| Next.js | ^16.2.6 | Framework — App Router, SSR, Server Actions |
| React | ^19.2.6 | UI |
| TypeScript | ^5 | Lenguaje |
| Tailwind CSS | ^4 | Estilos (PostCSS plugin) |
| TanStack Query | ^5.95.2 | Caché y estado del servidor |
| MapLibre GL | ^5.24.0 | Mapas interactivos de negocios y rutas |
| React Hook Form | ^7.72.0 | Estado de formularios |
| Zod | ^4.3.6 | Validación de esquemas |
| shadcn | ^4.1.1 | CLI de componentes; aporta `shadcn/tailwind.css` |
| radix-ui + @radix-ui/react-* | ^1.x | Primitivas accesibles (dialog, slot, switch, tooltip) |
| class-variance-authority | ^0.7.1 | Variantes de componentes (`cva`) |
| Embla Carousel | ^8.6.0 | Carrusel de imágenes de productos |
| Sonner | ^2.0.7 | Notificaciones toast |
| next-themes | ^0.4.6 | Modo oscuro/claro |
| date-fns | ^4.1.0 | Formateo de fechas (locale `es`) |
| input-otp | ^1.4.2 | Input OTP para verificación de email |
| react-day-picker | ^9.14.0 | Selector de fechas en ofertas |
| lucide-react | ^1.17.0 | Iconos |
| clsx + tailwind-merge | ^2.1.1 / ^3.5.0 | Merge de clases (`cn()`) |
| tw-animate-css | ^1.4.0 | Animaciones CSS |

---

> Con `NEXT_PUBLIC_USE_MOCK=true` la app funciona sin backend. Útil para desarrollo de UI.
>
> **Ojo:** el toggle es `process.env.NEXT_PUBLIC_USE_MOCK !== "false"`. Si la variable
> falta, la app arranca en **modo mock**, no en modo real. Las rutas de viaje son la
> excepción: no tienen datos mock y siempre pegan a la API.

---

## Desarrollo local

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000
npm run build   # build de producción
npm run lint    # ESLint
```

---
## Estructura del proyecto

```
frontend/src/
├── app/                              # App Router — páginas y layouts
│   ├── layout.tsx                    # Root layout: ThemeProvider, QueryProvider, Navbar,
│   │                                 # SessionWatcher, Toaster. Fuentes Geist + Montserrat
│   ├── page.tsx                      # Home — hero, negocios populares, categorías, ofertas
│   ├── globals.css                   # Variables CSS (tema rosa/magenta), animaciones, Tailwind v4
│   ├── auth/
│   │   ├── login/page.tsx            # Login con email y contraseña
│   │   ├── register/page.tsx         # Registro de nueva cuenta
│   │   ├── confirm/page.tsx          # Verificación de email (código OTP 6 dígitos)
│   │   └── forgot-password/page.tsx  # Recuperación de contraseña (2 pasos)
│   ├── businesses/
│   │   ├── loading.tsx               # Skeleton loader del directorio
│   │   ├── page.tsx                  # Directorio público con filtros y búsqueda
│   │   └── [id]/page.tsx             # Perfil público: galería, horarios, catálogo, ofertas
│   ├── products/page.tsx             # Catálogo global (marketplace con seed aleatoria)
│   ├── flash-offers/page.tsx         # Ofertas activas con filtro por categoría
│   ├── map/page.tsx                  # Mapa público de negocios + GPS del visitante
│   ├── travels/page.tsx              # Mapa de rutas de viaje y encomiendas
│   ├── search/
│   │   ├── loading.tsx               # Skeleton loader de búsqueda
│   │   └── page.tsx                  # Búsqueda global de negocios
│   └── dashboard/
│       ├── layout.tsx                # Layout del panel: sidebar (solo desktop) + área principal
│       ├── page.tsx                  # Panel principal del owner (lista negocios o CTA)
│       ├── businesses/
│       │   ├── new/page.tsx          # Crear nuevo negocio
│       │   └── [id]/
│       │       ├── page.tsx          # Panel del negocio: inventario y acciones rápidas
│       │       ├── settings/page.tsx # Editar info + galería de imágenes + horarios
│       │       ├── map/page.tsx      # Colocar/actualizar el pin del negocio
│       │       ├── products/
│       │       │   ├── page.tsx      # Inventario completo de productos
│       │       │   └── [productId]/page.tsx  # Editar producto + gestión de imágenes
│       │       ├── offers/
│       │       │   ├── page.tsx      # Listado de ofertas relámpago
│       │       │   └── new/page.tsx  # Crear oferta relámpago
│       │       └── routes/
│       │           └── new/page.tsx  # Constructor interactivo de rutas de viaje
│       └── products/
│           └── new/page.tsx          # Crear producto (recibe businessId por query param)
├── actions/                          # Server Actions (Next.js "use server")
│   ├── auth.ts                       # login, register, confirm, logout, session
│   └── mutations.ts                  # negocios, productos, imágenes, ofertas
├── components/
│   ├── ui/                           # Componentes base (shadcn/ui)
│   │   ├── badge.tsx, button.tsx, card.tsx, dialog.tsx, input.tsx, label.tsx,
│   │   ├── textarea.tsx, switch.tsx, skeleton.tsx, separator.tsx, tooltip.tsx,
│   │   ├── popover.tsx, calendar.tsx, pagination.tsx, sonner.tsx,
│   │   ├── field.tsx, input-group.tsx, input-otp.tsx, file-upload.tsx,
│   │   ├── carousel.tsx              # Wrapper de Embla Carousel
│   │   ├── map.tsx                   # Wrapper de MapLibre GL (Map, MapMarker, MapRoute…)
│   │   └── business-map.tsx          # Mapa de un solo negocio con pin arrastrable
│   ├── dashboard/                    # Componentes del panel de owner
│   │   ├── active-business-button.tsx    # Reactivar negocio pausado
│   │   ├── back-button.tsx               # Botón de retroceso
│   │   ├── business-dashboard-card.tsx   # Card de negocio con acciones rápidas
│   │   ├── business-settings-form.tsx    # Formulario de edición + horarios
│   │   ├── calendar-widget.tsx           # Widget de calendario
│   │   ├── delete-business-button.tsx    # Eliminar negocio con confirmación
│   │   ├── delete-image-button.tsx       # Eliminar imagen de galería
│   │   ├── delete-product-button.tsx     # Eliminar producto
│   │   ├── flash-offer-card.tsx          # Card de oferta (modo público y dashboard)
│   │   ├── image-uploader.tsx            # Subida de imágenes con preview
│   │   ├── media-manager.tsx             # Gestor de galería (cover, delete)
│   │   ├── new-business-form.tsx         # Formulario de creación de negocio
│   │   ├── pause-business-button.tsx     # Pausar negocio (periodo de gracia)
│   │   └── product-edit-form.tsx         # Formulario de edición de producto
│   ├── business/
│   │   └── product-catalog.tsx       # Catálogo con buscador (Client Component)
│   ├── navbar.tsx                    # Barra de navegación sticky
│   ├── nav-search-input.tsx          # Buscador del navbar (useSearchParams + Suspense)
│   ├── become-owner-cta.tsx          # CTA para visitantes sin negocio
│   ├── business-card.tsx             # Card reutilizable de negocio
│   ├── dashboard-client-content.tsx  # Contenido del dashboard con estado y toasts
│   ├── date-time-picker.tsx          # Selector de fecha y hora (ofertas, rutas)
│   ├── delete-offer-button.tsx       # Eliminar oferta relámpago
│   ├── pagination-bar.tsx            # Paginación con ellipsis inteligente
│   ├── query-provider.tsx            # TanStack Query Provider
│   ├── search-filters.tsx            # CategoryFilter y SearchBar reutilizables
│   ├── session-watcher.tsx           # Detecta expiración de sesión en cliente
│   └── theme-provider.tsx            # next-themes Provider
├── hooks/
│   └── use-data.hook.ts              # Hooks de TanStack Query
├── lib/
│   ├── api.ts                        # Facade de API (fetch + normalizers + mock)
│   ├── utils.ts                      # cn(), getImageUrl(), getBusinessImageUrl(), getWhatsAppLink()
│   ├── validations.ts                # Schemas Zod para todos los formularios
│   ├── toast.ts                      # Helpers de notificaciones (appToast)
│   ├── get-query-client.ts           # Singleton de QueryClient para SSR
│   ├── map-config.ts                 # MAP_CENTER, MAP_DEFAULT_ZOOM, getPinColor()
│   └── osrm.ts                       # Cliente del motor de ruteo OSRM
├── types/
│   └── index.ts                      # Business, Product, User, Schedule, FlashOffer…
└── middleware.ts                     # Protección de rutas /dashboard + RBAC
```

> Los tipos de rutas de viaje (`TravelRoute`, `CreateTravelRouteDTO`, `TravelRouteStatus`)
> se exportan desde `lib/api.ts`, no desde `types/index.ts`.

## Tema y estilos

El tema usa variables CSS con Tailwind v4 y una paleta **rosa/magenta** (se migró
desde el verde original para diferenciar la marca de la UI de WhatsApp).

| Variable | Claro | Oscuro |
|---|---|---|
| `--background` | `#feb8ff` | `#04040b` |
| `--foreground` | `#09131a` | `#e9f0f5` |
| `--card` | `#ffd6fa` | `#0a111e` |
| `--primary` | `#a3009e` | `#b92fbc` |
| `--accent` | `#bb28bd` | `#8e329a` |
| `--destructive` | `#f22a36` | `#f22a36` |
| `--radius` | `0.75rem` | `0.625rem` |

Deuda conocida de la paleta: `--secondary`, `--muted` y los `--chart-*` siguen en la
gama azul/verde del tema anterior, y el `--background` claro es un rosa muy saturado
con poco contraste contra `--card`.

**Fuentes:** `globals.css` declara `--font-sans: Space Grotesk`, pero `layout.tsx`
carga **Geist** y la asigna a `--font-sans` en el `<html>`, que gana por especificidad.
La fuente efectiva es Geist. Montserrat se carga en `--font-montserrat` y no se usa.

**Transiciones:** `globals.css` aplica un `transition` de color a `*, *::before, *::after`
para suavizar el cambio de tema. Es global, así que también afecta hovers y estados de
foco de todos los elementos.

Animaciones personalizadas disponibles como clases utilitarias:
- `.animate-fade-in` — opacidad 0→1 en 0.5s
- `.animate-slide-up` — traslación Y + opacidad en 0.5s

Ambas usan `forwards`, por eso se combinan con `opacity-0` en el markup.

> `.no-scrollbar` se usa en la home, el catálogo global y `search-filters.tsx`,
> pero **no está definida** en `globals.css`.

## Autenticación

### Flujo

```
1. POST /auth/register   → Cognito crea usuario, envía código al email
2. POST /auth/confirm    → Verifica código OTP de 6 dígitos
3. POST /auth/login      → Obtiene idToken + datos del usuario
4. setCookies()          → Guarda tokens en cookies
5. middleware.ts         → Protege /dashboard verificando cookies
```

### Cookies

| Cookie | httpOnly | Contenido |
|---|---|---|
| `auth_token` | ✓ | idToken de Cognito (para Server Actions y Server Components) |
| `auth_token_client` | ✗ | idToken de Cognito (para `apiFetch` en Client Components) |
| `user_role` | ✗ | `visitor` / `owner` / `admin` |
| `user_data` | ✓ | JSON del objeto User |

> Se necesitan dos cookies del token porque `httpOnly: true` impide que JavaScript del browser lo lea. `auth_token_client` es la copia legible por el cliente para que `apiFetch` pueda enviar el `Authorization` header desde hooks y componentes cliente.

### Middleware (RBAC)

El middleware aplica solo a `/dashboard/:path*` y `/auth/:path*`:

- Usuarios autenticados que visitan `/auth/*` → redirige a `/`
- `/dashboard/*` sin token válido → redirige a `/auth/login?expired=1` y limpia cookies
- Rol `visitor` intentando acceder a sub-rutas del dashboard → redirige a `/dashboard`

El middleware decodifica el JWT localmente (sin llamar al backend) para verificar expiración.

---

## Capa de API (`lib/api.ts`)

### Modo Mock vs Real

```typescript
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
// true  → datos en memoria (sin backend)
// false → API real en AWS Lambda
```

### `apiFetch` — función central

Funciona en ambos contextos:
- **Server Components / Server Actions**: lee el token de `next/headers` (cookie `auth_token` httpOnly)
- **Client Components / hooks**: lee el token de `document.cookie` (`auth_token_client`)

Si el token está expirado, limpia las cookies y lanza error. Si el backend responde `401`, también limpia la sesión.

### Normalizers

El backend devuelve mezcla de `camelCase` (relaciones) y `snake_case` (columnas DB). Los normalizers convierten todo a `snake_case` para los tipos del frontend:

```
normalizeSchedule()      → Schedule
normalizeCategory()      → Category
normalizeBusinessImage() → BusinessImage
normalizeProductImage()  → ProductImage
normalizeProduct()       → Product
normalizeFlashOffer()    → FlashOffer
normalizeBusiness()      → Business
```

Patrón: `raw.camelCase ?? raw.snake_case ?? defaultValue`.

### Funciones disponibles

**Lectura pública:**
```typescript
getCategories()
getBusinesses(opts?)                          // filtros: category_id, query + paginación
getBusinessById(id)                           // incluye images, schedules, flashOffers
getProductsByBusinessId(businessId, opts?)    // paginación: limit (default 5), offset
getBusinessProductById(businessId, productId) // producto con images[]
getFlashOffers(opts?)                         // filtros: categoryId + paginación (default limit 12)
getBusinessOffers(businessId, opts?)          // paginación: limit (default 10), offset
getProducts(query)                            // GET /search — devuelve solo products[]
getGlobalProducts(opts?)                      // GET /products/all — q, categoryId, seed, paginación
getBusinessProducts(businessId)               // lista sin paginar
getOwnerBusinesses()                          // requiere token — negocios del owner
getOwnerBusinessesById(id)                    // requiere token — negocio propio por ID
```

> `getProducts(query)` pega a `/search`, no a `/products/all`. Para el catálogo global
> se usa `getGlobalProducts()`, que devuelve `GlobalProduct` (incluye `business_id`,
> `business_name` y `cover_image`).
>
> `getProductById(id)` existe pero devuelve `null` fuera de modo mock: el backend no
> tiene ese endpoint. Usar `getBusinessProductById(businessId, productId)`.

**Mutaciones de negocio:**
```typescript
createBusiness(data)
updateBusiness(id, data)
pauseBusiness(businessId)    // inicia periodo de gracia 30 días
activeBusiness(businessId)   // cancela periodo de gracia y reactiva
deleteBusiness(businessId)   // eliminación definitiva
updateBusinessCoordinates(businessId, latitude, longitude)
updateBusinessSchedules(businessId, schedules)
```

**Rutas de viaje:**
```typescript
getTravelRoutes(opts?)                        // público — origin, destination, date,
                                              // accepts_packages, paginación (default 10)
getBusinessTravelRoutes(businessId)           // todas las rutas de un negocio
createTravelRoute(businessId, data)           // requiere token
updateTravelRouteStatus(businessId, routeId, status)
deleteTravelRoute(businessId, routeId)
```

> Las funciones de rutas de viaje **no respetan `USE_MOCK`**: siempre llaman a la API real.

**Mutaciones de producto:**
```typescript
createBusinessProduct(businessId, data)
updateBusinessProduct(businessId, productId, data)
deleteBusinessProduct(businessId, productId)
```

**Mutaciones de oferta:**
```typescript
createFlashOffer(businessId, data)
deleteFlashOffer(businessId, offerId)
```

**Imágenes:**
```typescript
getPresignedUrl(entityType, entityId, mimeType)
uploadFileToS3(url, file)                          // PUT directo a S3, sin Authorization
confirmUpload(entityType, entityId, s3Key, isCover?)
deleteImage(imageId, entityType)
setCoverImage(imageId, entityType)
```

**Utilidades exportadas:**
```typescript
isTokenExpired(token)   // verifica expiración de JWT
clearAuthSession()      // limpia cookies de auth en el cliente
```

> `clearAuthSession()` borra `auth_token`, `user_role` y `user_data`, pero **no**
> `auth_token_client`. Como `auth_token` y `user_data` son httpOnly y el navegador no
> los puede borrar, en la práctica solo elimina `user_role` y deja el token legible.

---

## Hooks (`hooks/use-data.hook.ts`)

```typescript
useCategories()          // staleTime: Infinity, no refetch on focus
useBusinesses(filters?)  // staleTime: 5 min — filtros: category_id, query
useMyBusinesses()        // staleTime: 5 min — negocios del owner autenticado
useBusiness(id)          // staleTime: 10 min — con initialData desde my-business-list
useFlashOffers(categoryId?) // staleTime: 1 min, refetch on focus
```

---

## Validaciones (`lib/validations.ts`)

| Schema | Uso | Campos clave |
|---|---|---|
| `LoginSchema` | Formulario de login | email, password |
| `UserRegistrationSchema` | Registro con confirmación | email, password (8+), confirmPassword |
| `ConfirmCodeSchema` | Verificación de email | email, code (6 dígitos numéricos) |
| `ForgotPasswordSchema` | Recuperación de contraseña | email |
| `ResetPasswordSchema` | Nueva contraseña con código | email, code (6 dígitos), newPassword (8+) |
| `BusinessRegistrationSchema` | Crear/editar negocio | name (3+), category_id, phone?, address?, google_maps_url? |
| `ProductRegistrationSchema` | Crear/editar producto | name (2+), price (>0), is_available |
| `FlashOfferRegistrationSchema` | Crear oferta relámpago | title (5+), discount_pct (1-100), starts_at, expires_at |
| `ScheduleDaySchema` | Un día de horario | day_of_week (0-6), opens_at?, closes_at?, is_closed |
| `SchedulesSchema` | Array de horarios | schedules: ScheduleDaySchema[] |

Todos los schemas exportan también su tipo inferido: `LoginFormValues`, `BusinessRegistrationFormValues`, etc.

---

## Imágenes

### Construir URL de CloudFront

```typescript
import { getImageUrl } from "@/lib/utils";

getImageUrl(s3Key, "sm")  // 200px WebP
getImageUrl(s3Key, "md")  // 400px WebP (default)
getImageUrl(s3Key, "lg")  // 800px WebP
// Si s3Key es null/undefined o CDN no está configurado → "/placeholder.jpg"
```

### Flujo interno de subida

```
1. POST /upload/presigned-url  → url firmada + key
2. PUT {url}                   → binario directo a S3 (sin Authorization header)
3. POST /upload/confirm        → registra en DB
4. Lambda image-processor      → genera sm/md/lg WebP (asíncrono ~2s)
```

---

## Server Actions (`actions/`)

### `auth.ts`

```typescript
registerAction(email, password)          // POST /auth/register
confirmEmailAction(email, code)          // POST /auth/confirm
resendCodeAction(email)                  // POST /auth/resend-code
loginAction(email, password)             // POST /auth/login → setCookies → redirect /dashboard
forgotPasswordAction(email)              // POST /auth/forgot-password
resetPasswordAction(email, code, newPassword) // POST /auth/reset-password
upgradeRoleAction()                      // POST /auth/become-owner → actualiza cookie user_role
logoutAction()                           // limpia las 4 cookies → redirect /
getAuthSession()                         // lee cookies → { isLoggedIn, role, user }
```

### `mutations.ts`

**Negocios:**
```typescript
createBusinessAction(data)               // → redirect /dashboard?status=created
updateBusinessAction(id, data)           // revalidatePath
updateSchedulesAction(businessId, data)  // revalidatePath
pauseBusinessAction(businessId)          // → redirect /dashboard?status=paused
activeBusinessAction(businessId)         // → redirect /dashboard?status=active
deleteBusinessAction(businessId)         // → redirect /dashboard?status=deleted
```

**Productos:**
```typescript
createProductAction(businessId, data)              // → redirect /dashboard/businesses/:id?status=product_added
updateProductAction(businessId, productId, data)   // revalidatePath
deleteProductAction(businessId, productId)         // → redirect /dashboard/businesses/:id?status=product_deleted
```

**Imágenes:**
```typescript
getPresignedUrlAction(entityType, entityId, mimeType)
confirmUploadAction(businessId, productId?, entityType, s3Key, isCover?)
deleteImageAction(businessId, productId?, imageId, entityType)
setCoverImageAction(businessId, productId?, imageId, entityType)
```

**Ofertas:**
```typescript
createFlashOfferAction(businessId, data)  // → redirect /dashboard/businesses/:id/offers?status=offer_created
deleteFlashOfferAction(businessId, offerId)
```

Todas las acciones de mutación llaman a `revalidatePath()` en las rutas afectadas para invalidar el caché de Next.js.

---

## Tipos (`types/index.ts`)

```typescript
type Role = 'admin' | 'owner' | 'visitor'
type ImageSize = 'sm' | 'md' | 'lg'

interface User {
  id: string;
  cognito_sub?: string;
  email: string;
  emailVerified: boolean;
  role: Role;
  createdAt: string;
}

interface Category { id, name, created_by?, created_at }

interface Business {
  id, owner_id, category_id?, name, description?, phone?,
  address?, maps_url?, latitude?, longitude?,
  is_active, created_at, updated_at,
  // Relaciones opcionales (presentes según el endpoint)
  coverImage?, category?, images?, schedules?, products?, flash_offers?
}

interface Image { id, s3_key, size: ImageSize, is_cover, created_at }
interface BusinessImage extends Image { business_id }
interface ProductImage extends Image { product_id }

interface Product {
  id, business_id, name, description?, price, is_available,
  created_at, updated_at, images?
}

interface Schedule {
  id, business_id, day_of_week (0-6), opens_at, closes_at, is_closed
}

interface FlashOffer {
  id, business_id, title, description?, discount_pct?,
  starts_at, expires_at, is_active, created_at, business?
}
```

---

## Páginas principales

### Públicas

| Ruta | Descripción |
|---|---|
| `/` | Home con hero, negocios populares, categorías y ofertas activas |
| `/businesses` | Directorio con filtro por categoría, búsqueda y skeleton loader |
| `/businesses/:id` | Perfil del negocio: info, horarios, catálogo con carrusel de imágenes |
| `/products` | Catálogo global con seed aleatoria, filtros y botón "Mezclar catálogo" |
| `/flash-offers` | Todas las ofertas activas con filtro por categoría |
| `/map` | Mapa de negocios con pins por categoría y GPS del visitante |
| `/travels` | Mapa de rutas de viaje y encomiendas con filtros de pasajeros/paquetería |
| `/search` | Búsqueda global de negocios con skeleton loader |

### Auth

| Ruta | Descripción |
|---|---|
| `/auth/login` | Login — redirige a `/` si ya está autenticado |
| `/auth/register` | Registro |
| `/auth/confirm` | Verificación de email con input OTP |
| `/auth/forgot-password` | Recuperación de contraseña (2 pasos en la misma página) |

### Dashboard (requiere auth)

| Ruta | Rol mínimo | Descripción |
|---|---|---|
| `/dashboard` | visitor | Panel principal — muestra CTA si es visitor |
| `/dashboard/businesses/new` | owner | Crear negocio |
| `/dashboard/businesses/:id` | owner | Panel del negocio: inventario y acciones |
| `/dashboard/businesses/:id/settings` | owner | Editar info + galería de imágenes + horarios |
| `/dashboard/businesses/:id/map` | owner | Colocar o actualizar el pin del negocio |
| `/dashboard/businesses/:id/routes/new` | owner | Constructor interactivo de rutas de viaje |
| `/dashboard/businesses/:id/products` | owner | Inventario completo |
| `/dashboard/businesses/:id/products/:productId` | owner | Editar producto + gestión de imágenes |
| `/dashboard/businesses/:id/offers` | owner | Gestionar ofertas relámpago |
| `/dashboard/businesses/:id/offers/new` | owner | Crear oferta |
| `/dashboard/products/new?businessId=` | owner | Crear producto |

---

## Componentes destacados

### `MediaManager` (`components/dashboard/media-manager.tsx`)
Gestor completo de galería de imágenes para negocios y productos. Permite subir nuevas imágenes, establecer cover y eliminar. Usa `image-uploader.tsx` internamente y llama a las Server Actions de imagen.

### `ImageUploader` (`components/dashboard/image-uploader.tsx`)
Componente cliente para subir imágenes. Valida tipo (JPG/PNG/WebP) y tamaño. Muestra preview local inmediato mientras sube. Ejecuta el flujo de 3 pasos: presigned URL → PUT S3 → confirm.

### `Carousel` (Embla)
Usado en el modal de producto en `/businesses/:id`. Muestra todas las imágenes del producto con navegación prev/next.

### `SessionWatcher` (`components/session-watcher.tsx`)
Componente cliente que verifica periódicamente si el token expiró y redirige al login automáticamente.

### `PaginationBar` (`components/pagination-bar.tsx`)
Paginación reutilizable con ellipsis inteligente. Usada en el directorio de negocios y listados del dashboard.

### `SearchFilters` (`components/search-filters.tsx`)
Exporta `CategoryFilter` y `SearchBar` como componentes independientes y reutilizables.

### `Map` (`components/ui/map.tsx`)
Wrapper de MapLibre GL. Exporta `Map`, `MapControls`, `MapMarker`, `MarkerContent`,
`MarkerPopup` y `MapRoute`. Toda página que necesite un mapa pasa por aquí — nunca se
instancia `maplibregl.Map` directamente. El estilo del popup nativo se neutraliza en
`globals.css` para poder renderizar componentes propios dentro.

### `BusinessMap` (`components/ui/business-map.tsx`)
Mapa de un solo negocio con pin arrastrable. Lo usa el owner para fijar coordenadas
desde `/dashboard/businesses/:id/map`.

### `ProductCatalog` (`components/business/product-catalog.tsx`)
Catálogo del perfil público con buscador. Es Client Component para evitar el error de
hidratación que causaban los IDs dinámicos de Radix (`Dialog`, `Carousel`). El filtro
es client-side sobre los productos ya cargados.

### `DateTimePicker` (`components/date-time-picker.tsx`)
Selector combinado de fecha y hora. Lo usan el formulario de ofertas relámpago y el
constructor de rutas de viaje.

### `QueryProvider` (`components/query-provider.tsx`)
Envuelve la app con `QueryClientProvider` de TanStack Query. Usa `getQueryClient()` para el singleton SSR-compatible.

---

## Reglas de negocio en el frontend

| Regla | Dónde se aplica |
|---|---|
| Máx 30 productos — botón deshabilitado con tooltip | `/dashboard/businesses/:id/page.tsx` |
| Máx 5 rutas de viaje activas | Validado en backend; el frontend muestra el `422` |
| Solo owners pueden acceder al dashboard (sub-rutas) | `middleware.ts` |
| Visitors redirigidos a `/dashboard` (CTA become-owner) | `middleware.ts` |
| Token expirado → logout automático | `apiFetch` + `SessionWatcher` |
| Imágenes: solo JPG/PNG/WebP | `FileUpload` + `ImageUploader` |
| Negocio pausado requiere periodo de gracia antes de eliminar | `DeleteBusinessButton` |

---

## Notas de desarrollo

- El carrusel en el modal de producto requiere `getBusinessProductById` para obtener `images[]`. `getProductsByBusinessId` solo devuelve `coverImage` como string plano.
- `NEXT_PUBLIC_USE_MOCK=true` es útil para desarrollar UI sin backend activo. Los datos mock están en `lib/api.ts`.
- Las redirecciones post-acción usan query params `?status=` para mostrar toasts de feedback en la página destino (ej. `?status=created`, `?status=paused`).
- `getQueryClient()` retorna un singleton en el cliente y una instancia nueva por request en el servidor (patrón recomendado para SSR con TanStack Query).
- `apiFetch` es portable: funciona en Server Components (lee `next/headers`), Server Actions y Client Components (lee `document.cookie`).
- Las páginas de mapa usan `h-[calc(100vh-4rem)]` asumiendo que el navbar mide exactamente `h-16`. Si cambia la altura del navbar hay que ajustar ambas páginas.

---

## Problemas conocidos (frontend)

Detectados al contrastar la documentación con el código el 2026-12-18 y
atendidos en la misma fecha durante el trabajo de UX/UI.

| # | Problema | Archivo | Estado |
|---|---|---|---|
| F1 | Los enlaces de categoría de la home mandaban el **nombre** como `categoryId`; el backend exige UUID, así que la búsqueda por categoría no devolvía nada | `app/page.tsx` | ✅ Enlazan a `/businesses?category=<uuid>` |
| F2 | `clearAuthSession()` no borraba `auth_token_client`, así que `apiFetch` seguía mandando un token expirado | `lib/api.ts` | ✅ Corregido |
| F3 | "Abierto / Cerrado" solo miraba `is_closed`, no la hora | `business-card.tsx`, `businesses/[id]/page.tsx` | ✅ `isOpenNow()` compartido en `lib/utils.ts`; `app/map/page.tsx` ya no duplica la lógica |
| F4 | El filtro por categoría de ofertas se aplicaba después de paginar: totales y páginas quedaban mal | `lib/api.ts` → `getFlashOffers` | ✅ Se filtra antes de paginar |
| F5 | El buscador del catálogo filtraba solo la página actual de 10 productos | `business/product-catalog.tsx` | ✅ Escribe `?q=` en la URL con debounce y busca en todo el catálogo |
| F6 | `.no-scrollbar` se usaba pero no estaba definida | `app/globals.css` | ✅ Definida, junto con `.scrim-bottom` |
| F7 | `/search` no mostraba la imagen del negocio | `app/search/page.tsx` | ✅ Portada con placeholder; **falta** aún buscar productos, no solo negocios |
| F8 | "Configuración" apuntaba a `#` y el bloque "Salir" no tenía handler | `app/dashboard/layout.tsx` | ✅ `components/dashboard/sidebar-nav.tsx` con logout real |
| F9 | Los cards de producto abrían el modal desde un `div`: no eran accesibles por teclado | `business/product-catalog.tsx` | ✅ Ahora son `<button>` |
| F10 | Los precios se imprimían como `${price}` sin formato de moneda | varios | ✅ `formatPrice()` (Intl, es-MX/MXN) |
| F11 | El navbar mezclaba dos escalas tipográficas en los enlaces de escritorio | `components/navbar.tsx` | ✅ Un solo `NAV_LINKS` para escritorio y móvil |
| F12 | El sidebar del dashboard es `hidden md:flex`: no hay navegación de panel en móvil | `app/dashboard/layout.tsx` | ⬜ Pendiente |

### Restablecimiento de contraseña — pendientes

Revisados el 2026-12-18. **Documentados a propósito, sin corregir.** El flujo
funciona en el camino feliz; lo que falla son los bordes.

| # | Pendiente | Archivo | Estado |
|---|---|---|---|
| F13 | `/auth/forgot-password` solo atrapa `LimitExceededException`. Un correo inexistente hace que Cognito lance `UserNotFoundException`, que cae al handler genérico y sale como **500 "Error interno del servidor"**. Eso permite enumerar qué cuentas existen y contradice el comentario del propio endpoint, que promete no revelarlo | backend `auth.router.ts:181` | ⬜ Pendiente |
| F14 | `PreventUserExistenceErrors` no se configura al crear el App Client, así que vía API queda en `LEGACY` y Cognito sí distingue usuario inexistente. Es la causa de raíz de F13 | `infra/modules/cognito.py` | ⬜ Pendiente (requiere cambio en AWS) |
| F15 | Un usuario registrado pero sin verificar que pide recuperación recibe `InvalidParameterException`, tampoco manejado → otro 500 | backend `auth.router.ts:181` | ⬜ Pendiente |
| F16 | Las reglas de contraseña no coinciden en cuatro lugares: Cognito exige mayúscula + minúscula + número; el backend mayúscula + número; el frontend solo 8 caracteres; y el texto visible al usuario pide **un carácter especial que nadie exige**. La autoridad real es Cognito | `infra/modules/cognito.py:30`, backend `auth.router.ts:43`, `lib/validations.ts:70`, `auth/forgot-password/page.tsx` | ⬜ Pendiente |
| F17 | En el paso de captura del código no hay "reenviar código": solo "Cambiar correo", que regresa al paso 1 **sin limpiar el OTP anterior**. `/auth/resend-code` existe pero sirve para confirmación de registro, no para recuperación | `auth/forgot-password/page.tsx` | ⬜ Pendiente |
| F18 | Los recuadros de error de las páginas de auth usan `bg-red-50 / border-red-200 / text-red-600` fijos, sin variante para tema oscuro | `app/auth/*/page.tsx` | ⬜ Pendiente |

**Cómo funciona hoy** (para quien lo retome): es el flujo nativo de Cognito, sin
tokens propios ni tabla de recuperación. `POST /auth/forgot-password` dispara
`ForgotPasswordCommand` y Cognito manda un código de 6 dígitos al correo;
`POST /auth/reset-password` lo valida con `ConfirmForgotPasswordCommand`. El
frontend es una máquina de tres pasos (`request` → `reset` → `success`) en
`app/auth/forgot-password/page.tsx`, y al terminar redirige al login tras 3
segundos sin iniciar sesión automáticamente.

### Otros arreglos de UX/UI aplicados el 2026-12-18

- **Paleta**: el fondo pasó de rosa saturado (`#feb8ff`) a un neutro con tinte
  rosa (`#fdf8fc`) con tarjetas blancas; el magenta queda para botones, enlaces
  y badges. Todos los pares de color cumplen WCAG AA (ver la tabla de tema).
- **Contraste del botón de WhatsApp**: el texto blanco sobre `#25D366` daba
  1.98:1. Ahora es negro (10.6:1).
- **Transición global**: `*, *::before, *::after { transition: ... }` afectaba
  todos los hovers de la aplicación. Ahora se limita a `.theme-transition`,
  que el toggle de tema aplica durante 300 ms, y respeta
  `prefers-reduced-motion`.
- **Foco visible**: regla `:focus-visible` en `@layer base`.
- **Salto al contenido**: primer tab stop en `app/layout.tsx`.
- **Footer**: `components/site-footer.tsx`; la aplicación no tenía ninguno.
- **Tarjetas clicables completas** con un solo tab stop (`after:absolute after:inset-0`).
- **Badge de descuento de ofertas**: colgaba de un contenedor vacío de altura
  cero; ahora se ancla a la tarjeta.
- **Badges del panel**: `bg-green-100 / bg-red-100` no tenían variante oscura.
- **Fuentes**: Montserrat se descargaba sin usarse. La fuente efectiva es Geist
  y `--font-sans` ya no declara Space Grotesk, que nunca se cargó.
- **`COLOR_DEFAULT`** en `lib/map-config.ts` seguía siendo el verde del tema
  anterior.
- **Estados vacíos** en la home y skeleton del directorio acorde a la tarjeta real.
