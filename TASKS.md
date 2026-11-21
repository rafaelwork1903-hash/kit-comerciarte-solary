# TASKS.md — Plan de tareas secuenciales (ComerciArte SolarKit)

> Archivo guía para ejecución secuencial por el agente IA: **1 tarea = 1 rama nueva desde `main` actualizado = 1 PR**.
> Cada tarea debe seguir estrictamente [AGENTS.md](./AGENTS.md) y no iniciar la siguiente hasta que la anterior esté mergeada en `main`.

## Reglas obligatorias para cada tarea

1. **Git y ramas:** actualizar `main` (`git fetch origin && git checkout main && git pull`) y crear la rama indicada para la tarea. **Nunca** trabajar ni pushear directo a `main`.
2. **Lectura previa:** leer `MEMORY.md` al inicio; si la tarea toca UI, releer `PRODUCT.md` y `DESIGN.md` e **invocar obligatoriamente la skill `impeccable`** antes de escribir código.
3. **Runtime:** usar siempre Node 26 LTS (`nvm use 26`).
4. **Arquitectura:** capa de datos aislada en `src/lib/data/` (los componentes nunca importan de `convex/`), cálculos y autorización autoritativos en Convex, TypeScript estricto sin `any`, UI en español / código y commits en inglés, cero redundancia ni código espagueti.
5. **Comandos prohibidos al agente:** no ejecutar `npx convex dev`, `npx convex deploy`, `npx convex import/export` ni `vercel`. Anotar los pasos manuales requeridos en `MEMORY.md` bajo `⚠️ NECESITA HUMANO:`.
6. **Cierre obligatorio de cada tarea:**
   - `npm run lint`, `npm run build` y `npm test` en verde (incluyendo pruebas para lo nuevo/modificado).
   - `.dsh/skills/impeccable/scripts/impeccable detect --json <archivos UI tocados>` sin hallazgos (`[]`).
   - Marcar la tarea completada (`[x]`) en este `TASKS.md`.
   - Reescribir `MEMORY.md` completo (≤ 50 líneas).
   - Commit con Conventional Commits y `git push -u origin <rama>` (el humano abre el PR y mergea).

---

## Resumen y orden de ejecución

| Orden | ID | Tarea | Rama | Depende de | Estado |
| :---: | --- | --- | --- | --- | :---: |
| 1 | `TASK-01` | Precios mayoristas por artículo y descuento automático de Kit Solar | `feat/wholesale-kit-pricing` | `main` | `[x] Completada` |
| 2 | `TASK-02` | Montaje automático del 7% sobre importe del kit y garantía del 5% | `feat/montaje-seven-percent` | `TASK-01` mergeada | `[x] Completada` |
| 3 | `TASK-03` | Directorio para logo SVG y rebranding a **ComerciArte SolarKit** | `feat/brand-comerciarte-logo` | `main` (+ entrega del SVG) | `[x] Completada` |

---

## TASK-01 — Precios mayoristas en artículos y descuento automático de Kit Solar

- **Estado:** `[x] Completada`
- **Rama:** `feat/wholesale-kit-pricing` (desde `main` actualizado)
- **Objetivo:**
  - Agregar **precio mayorista** al formulario de creación/edición de artículos del administrador.
  - **No mostrar nunca** el precio mayorista en el catálogo público del cliente; sirve únicamente para calcular automáticamente el precio y el ahorro cuando el pedido califica como **Kit Solar** (`panel` + `inversor` + `batería`).
  - Eliminar la configuración manual de descuentos para kits por parte del admin.
  - Mostrar al cliente exactamente **cuánto ahorra en monto neto y en porcentaje** respecto al importe total con precios minoristas.

### Alcance técnico

1. **Backend y reglas compartidas (`convex/`):**
   - `convex/schema.ts`:
     - Agregar `wholesalePrice: v.optional(v.number())` en `products` (opcional en schema para compatibilidad retroactiva con productos ya guardados en dev/prod).
     - Agregar `discountPercentage: v.optional(v.number())` en `orders`.
   - `convex/products.ts`:
     - Aceptar `wholesalePrice` en `create` y `update`.
     - Validar que `wholesalePrice` sea un número finito `>= 0` y `<= price` (mensaje claro en español si el precio mayorista supera al minorista).
   - `convex/lib/pricing.ts`:
     - Agregar `wholesalePrice?: number` a `PricedKitItem` y `discountPercentage: number` a `OrderTotals`.
     - En `calculateOrderTotals`:
       - `subtotal` = suma de precios minoristas (`qty * unitPrice`).
       - Si `isKit === true`: para cada ítem usar `effectiveUnitPrice = Math.min(item.unitPrice, item.wholesalePrice ?? item.unitPrice)` (fallback a `unitPrice` para productos legados sin `wholesalePrice`).
       - `kitEquipmentTotal = roundCurrency(sum(qty * effectiveUnitPrice))`.
       - `discount = roundCurrency(Math.max(0, subtotal - kitEquipmentTotal))`.
       - `discountPercentage = subtotal > 0 ? roundCurrency((discount / subtotal) * 100) : 0`.
       - Si `isKit === false`: `discount = 0` y `discountPercentage = 0`.
     - Retirar el cálculo manual de `calculateKitDiscount` del cálculo activo de pedidos (manteniendo compatibilidad de lectura con documentos antiguos de `kitPricing` en `convex/settings.ts` y `convex/lib/kitPricingDb.ts`).
   - `convex/orders.ts`:
     - En `orders.create`, leer autoritativamente `product.price` y `product.wholesalePrice` desde Convex, pasarlos a `calculateOrderTotals` y persistir `subtotal`, `discount`, `discountPercentage` y `total`.
   - `convex/seed.ts`: asignar `wholesalePrice` (< `price`) a todos los productos iniciales del catálogo de ejemplo.
   - `scripts/export-data.ts`: exportar `wholesale_price` en `products` y `discount_percentage` en `orders`.

2. **Capa de datos y store (`src/lib/data/`, `src/stores/`):**
   - `src/lib/data/types.ts` y `src/lib/data/products.ts`: incluir `wholesalePrice` en `CreateProductInput` / `UpdateProductInput` y en los hooks `useCreateProduct` / `useUpdateProduct`.
   - `src/stores/kitStore.ts`: pasar `wholesalePrice: entry.product.wholesalePrice` en `calculateKitSummary`.

3. **Frontend / UI (usar skill `impeccable` y tokens de `DESIGN.md`):**
   - `src/features/admin/AdminProductForm.tsx`:
     - Añadir campo obligatorio **Precio mayorista / Kit (USD)** junto a **Precio minorista (USD)**, con validación en cliente (`0 <= wholesalePrice <= price`) y texto de ayuda claro ("Uso interno para calcular el descuento automático en Kits Solares; no se muestra en el catálogo").
   - `src/features/admin/AdminInventoryTab.tsx`:
     - Mostrar al admin tanto el precio minorista como el precio mayorista (e indicar si a un producto antiguo aún le falta definir precio mayorista).
   - `src/features/catalog/ProductCard.tsx`:
     - Mantener únicamente el precio minorista (`product.price`). **Prohibido** mostrar `wholesalePrice` en el catálogo.
   - `src/features/admin/AdminMontajeTab.tsx`:
     - Retirar la sección de configuración manual de descuentos para kits y explicar brevemente que el descuento del kit se calcula automáticamente desde los precios mayoristas del inventario (la configuración de montaje se sustituye en `TASK-02`).
   - `src/features/kit-builder/KitSummaryPanel.tsx`, `src/features/checkout/CheckoutSection.tsx`, `src/features/orders/MyOrdersPage.tsx`, `src/features/admin/AdminOrdersTab.tsx`:
     - Cuando el pedido es Kit Solar y `discount > 0`, mostrar el ahorro en **monto neto y porcentaje** comparado contra el subtotal minorista (ej. `Ahorro Kit Solar (12.5%): -$315.00` + mensaje claro del ahorro usando los tokens semánticos `success-bg` / `success-fg` de `DESIGN.md`).

4. **Tests:**
   - Actualizar y añadir tests en `convex/lib/pricing.test.ts`, `convex/backend.test.ts`, `scripts/export-data.test.ts`, `src/stores/kitStore.test.ts`, `src/features/catalog/ProductCard.test.tsx` (asegurar que no muestra el precio mayorista), `src/features/kit-builder/KitSummaryPanel.test.tsx`, `src/features/admin/AdminOrdersTab.test.tsx` y `src/features/admin/AdminMontajeTab.test.tsx`.

### Criterios de aceptación (`TASK-01`)
- [x] El admin puede crear y editar productos con precio minorista y precio mayorista, bloqueando `wholesalePrice > price`.
- [x] En el catálogo cliente nunca se renderiza el precio mayorista.
- [x] Al armar un pedido sin kit (ej. solo paneles), cobra precio minorista y `discount === 0`.
- [x] Al completar un Kit Solar (`panel` + `inversor` + `batería`), calcula el importe con precios mayoristas y muestra al cliente tanto el monto neto ahorrado como el porcentaje de ahorro respecto al subtotal minorista.
- [x] El admin ya no configura reglas ni porcentajes manuales de descuento para kits.
- [x] Lint, build, tests e `impeccable detect` en verde.

### Acciones humanas tras mergear `TASK-01`
- Sincronizar dev (`npx convex dev --once`) y desplegar prod (`npx convex deploy`).
- Editar los productos existentes en el panel Admin para asignarles su precio mayorista (mientras no se editen, usan su precio minorista sin fallos).

---

## TASK-02 — Montaje del 7% sobre importe del kit y garantía del 5%

- **Estado:** `[x] Completada`
- **Rama:** `feat/montaje-seven-percent` (crear desde `main` **después** de mergear `TASK-01`)
- **Objetivo:**
  - Reemplazar las tarifas manuales de montaje por cantidad de paneles por un cálculo automático fijo del **7%** sobre el importe total del kit (a precios mayoristas).
  - Mantener la garantía extendida en el **5%**.
  - Eliminar la configuración manual obsoleta de montaje/kits para mantener la arquitectura limpia y sin código muerto.

> **Punto a verificar con el humano al iniciar `TASK-02`:** confirmar si el **5% de garantía** continúa calculándose sobre `(kitEquipmentTotal + montajeCost)` requiriendo montaje seleccionado (comportamiento vigente en `convex/lib/pricing.ts`), o si debe aplicarse únicamente sobre `kitEquipmentTotal`.

### Alcance técnico

1. **Backend y reglas compartidas (`convex/`):**
   - `convex/lib/pricing.ts`:
     - Definir `export const MONTAJE_RATE = 0.07;` junto a `export const GARANTIA_RATE = 0.05;`.
     - En `calculateOrderTotals`:
       - `kitEquipmentTotal = roundCurrency(subtotal - discount)` (importe neto del kit usando precios mayoristas de `TASK-01`).
       - `montajeApplied = params.montaje && isKit`.
       - `montajeCost = montajeApplied ? roundCurrency(kitEquipmentTotal * MONTAJE_RATE) : 0`.
       - `garantiaApplied = montajeApplied && params.garantia === true` (ajustar solo si el humano pide desvincularla).
       - `garantiaCost = garantiaApplied ? roundCurrency((kitEquipmentTotal + montajeCost) * GARANTIA_RATE) : 0` (ajustar base solo si el humano lo confirma).
       - `total = roundCurrency(kitEquipmentTotal + montajeCost + garantiaCost)`.
     - Remover helpers/tipos obsoletos de tramos de paneles (`MontajeTier`, `KitPricing`, `calculateMontajeCost`, `isMontajeConfigured`, `sortMontajeTiers`, `validateKitPricing`) una vez que ningún archivo los consuma.
   - `convex/orders.ts`: quitar la lectura de `loadKitPricing(ctx)` en `orders.create` y calcular totales únicamente con las constantes puras de `pricing.ts`.
   - `convex/schema.ts`: **conservar** las definiciones de tablas `settings` y `kitPricing` comentadas como legacy para no romper documentos existentes en Convex dev/prod ni `convex/exportData.ts` / `scripts/export-data.ts`.
   - Limpiar módulos backend sin uso (`convex/settings.ts`, `convex/lib/kitPricingDb.ts`) solo si no quedan referencias ni pruebas que dependan de ellas; de lo contrario simplificarlos limpiamente.

2. **Capa de datos, caché offline y store (`src/lib/`, `src/hooks/`, `src/stores/`):**
   - Simplificar `src/stores/kitStore.ts` (`calculateKitSummary` ya no requiere el parámetro `pricing`), `src/hooks/useOfflineCatalogCache.ts`, `src/lib/offlineDb.ts`, `src/lib/data/settings.ts` y `src/lib/data/types.ts` eliminando la dependencia de `kitPricing` para habilitar el montaje offline.

3. **Frontend / UI (usar skill `impeccable` y tokens de `DESIGN.md`):**
   - `src/features/admin/AdminPage.tsx`: retirar la pestaña obsoleta `"Montaje y Kits"` y eliminar `AdminMontajeTab.tsx` + `AdminMontajeTab.test.tsx` (al ser automáticos el descuento mayorista, el 7% de montaje y el 5% de garantía). Actualizar el subtítulo descriptivo del panel admin.
   - `src/features/kit-builder/KitSummaryPanel.tsx`:
     - Mostrar opción **"Incluir montaje e instalación (7%)"** con explicación clara ("Suma el 7% sobre el importe del kit") y monto calculado en vivo (`+formatCurrency(montajePreviewCost)`).
     - Mantener **"Incluir garantía extendida (5%)"** con su monto actualizado en vivo.
     - En el desglose `<dl>`, mostrar `Montaje técnico (7%)` y `Garantía extendida (5%)`.
   - `src/features/kit-builder/KitMobileDock.tsx`, `src/features/checkout/CheckoutSection.tsx`, `src/features/catalog/CatalogPage.tsx`: quitar el prop obsoleto `kitPricing`.
   - `src/features/admin/AdminOrdersTab.tsx` y `src/features/orders/MyOrdersPage.tsx`: reflejar el desglose limpio con `Montaje (7%)` y `Garantía (5%)` manteniendo compatibilidad visual con pedidos históricos.

4. **Tests:**
   - Actualizar y ampliar `convex/lib/pricing.test.ts`, `convex/backend.test.ts`, `src/stores/kitStore.test.ts`, `src/features/kit-builder/KitSummaryPanel.test.tsx`, `src/features/checkout/CheckoutSection.test.tsx`, `src/features/admin/AdminOrdersTab.test.tsx` y `src/hooks/useOfflineCatalogCache.test.ts`.

### Criterios de aceptación (`TASK-02`)
- [x] En cualquier Kit Solar, seleccionar montaje suma exactamente el **7%** del importe neto del kit (a precios mayoristas), incluso sin conexión (offline-first).
- [x] En pedidos que no son Kit Solar, ni el montaje ni la garantía están disponibles ni se cobran.
- [x] La garantía extendida se mantiene en el **5%**.
- [x] Se eliminó la UI y lógica muerta de tarifas por cantidad de paneles sin romper registros existentes en la BD de Convex.
- [x] Lint, build, tests e `impeccable detect` en verde.

### Acciones humanas tras mergear `TASK-02`
- Sincronizar dev (`npx convex dev --once`) y desplegar prod (`npx convex deploy`).

---

## TASK-03 — Logo SVG de empresa y rebranding a "ComerciArte SolarKit"

- **Estado:** `[x] Completada`
- **Rama:** `feat/brand-comerciarte-logo` (desde `main` actualizado)
- **Objetivo:**
  - Crear un directorio dedicado donde el humano colocará el logo oficial de la empresa en formato SVG.
  - Integrar dicho logo SVG en la interfaz y actualizar el nombre oficial de la aplicación a **ComerciArte SolarKit** en frontend, metadatos PWA y documentación de diseño.

### Flujo de trabajo en 2 pasos (coordinado con el humano)

#### Paso A — Crear el directorio para el logo SVG
1. Crear la carpeta `public/brand/` con un archivo guía `public/brand/README.md` indicando:
   - Ruta exacta donde colocar el archivo: `public/brand/logo.svg`.
   - Recomendaciones técnicas: `viewBox` limpio sin márgenes excesivos, fondo transparente y contraste legible sobre fondo blanco y modo oscuro (o indicar si el SVG tiene colores fijos de marca).
2. Si `public/brand/logo.svg` todavía **no existe**, detenerse en este punto, avisar al humano (y anotar en `MEMORY.md` bajo `⚠️ NECESITA HUMANO:`) para que agregue `public/brand/logo.svg` antes de ejecutar el Paso B.

#### Paso B — Integración del logo y rebranding (una vez disponible `public/brand/logo.svg`)
1. **Invocar skill `impeccable`** y releer `PRODUCT.md` y `DESIGN.md`.
2. **Componente de marca reutilizable (`src/components/ui/BrandLogo.tsx`):**
   - Crear un componente limpio exportado desde `src/components/ui/index.ts` que muestre `/brand/logo.svg` con proporciones consistentes (`object-contain`), `alt="ComerciArte SolarKit"` (o decorativo cuando acompaña al texto) y buen contraste tanto en modo claro como en modo oscuro (usar fondo sutil si el SVG tiene trazos oscuros fijos).
3. **Integración en el frontend:**
   - `src/components/layout/TopHeader.tsx`: reemplazar el ícono `<Sun />` + `"SolarKit"` por el logo oficial + `"ComerciArte SolarKit"`, cuidando que en móvil (360px+) no rompa la altura `h-14`, mantenga targets `min-h-11` y no colisione con `ConnectionStatusPill` ni la navegación.
   - `src/features/auth/AuthSection.tsx`: actualizar título por defecto a `"Inicia sesión en ComerciArte SolarKit"` e incluir el logo de marca si mejora la claridad sin agregar adorno innecesario.
   - `src/features/auth/ProfilePage.tsx`: actualizar `"Tu cuenta ComerciArte SolarKit"` y fallback `"Cliente ComerciArte SolarKit"`.
4. **Metadatos HTML y PWA:**
   - `index.html`: actualizar `<title>ComerciArte SolarKit — Catálogo Fotovoltaico</title>` y `<link rel="icon" type="image/svg+xml" href="/brand/logo.svg" />`.
   - `vite.config.ts`:
     - Incluir `"brand/*.svg"` en `VitePWA.includeAssets` para asegurar precache offline.
     - Actualizar `manifest.name` a `"ComerciArte SolarKit — Catálogo Fotovoltaico"` y `manifest.short_name` a `"ComerciArte SolarKit"`.
     - Actualizar la referencia del icono SVG del manifest a `/brand/logo.svg` (y actualizar `public/icons/icon.svg` / generar `icon-192.png` y `icon-512.png` si el entorno dispone de herramienta, o documentar en `MEMORY.md` si requiere exportación PNG).
5. **Documentación viva (`AGENTS.md §4.2.4`):**
   - Actualizar `DESIGN.md`, `PRODUCT.md` y `AGENTS.md` registrando el cambio intencional de nombre (**ComerciArte SolarKit**) y el uso del logo en `TopHeader`.
6. **Tests y auditoría UI:**
   - Añadir/actualizar tests que verifiquen el render del logo y nombre en `TopHeader` / `AuthSection`.
   - Ejecutar `impeccable` (`critique`/`audit` + `detect`) verificando contraste claro/oscuro y responsive móvil/desktop.

### Criterios de aceptación (`TASK-03`)
- [x] Existe `public/brand/` con `public/brand/logo.svg` integrado y servido offline por la PWA.
- [x] El encabezado muestra el logo de la empresa y el nombre **ComerciArte SolarKit** sin desbordar en pantallas móviles ni perder contraste en modo claro/oscuro.
- [x] El `<title>`, el manifest PWA y las pantallas de acceso/perfil muestran **ComerciArte SolarKit**.
- [x] `DESIGN.md` y `PRODUCT.md` reflejan el cambio de identidad visual.
- [x] Lint, build, tests e `impeccable detect` en verde.
