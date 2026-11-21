# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/wholesale-kit-pricing` (base: `main` en `a2be50c`).
- **Estado:** `TASK-01` completada, auditada y refactorizada. Siguiente: `TASK-02` (`feat/montaje-seven-percent`, tras mergear `TASK-01` en `main`).
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-01` — `feat/wholesale-kit-pricing`)
- **Esquema e inventario (`convex/schema.ts`, `convex/products.ts`):** `wholesalePrice: v.optional(v.number())` en `products` (fallback a `price` para legados) y validación unificada `0 <= wholesalePrice <= price` en `create` y `update` (también al bajar `price` por debajo del mayorista).
- **Fuente única de cálculo (`convex/lib/pricing.ts`, `convex/orders.ts`, `scripts/export-data.ts`):** `resolveWholesaleUnitPrice`, `calculateDiscountPercentage` y `resolveDiscountPercentage` centralizados y compartidos por Convex, frontend y script de exportación. `settings.updateKitPricing` limpia campos legados `discountMode`/`discountValue` al guardar.
- **UI y privacidad (`AdminProductForm`, `AdminInventoryTab`, `AdminMontajeTab`, `ProductCard`, `KitSummaryPanel`, `KitMobileDock`, `CheckoutSection`, `MyOrdersPage`, `AdminOrdersTab`, `FormFields`):**
  - Admin edita minorista y mayorista (`USD`), ve alerta en productos legados sin precio mayorista, y ya no tiene copy ni controles de descuento manual.
  - `wholesalePrice` **nunca** se muestra al cliente; el ahorro neto y porcentual se resalta con tokens `success-bg`/`success-fg` en kit, dock móvil, recibo de checkout y pedidos.
  - `FieldLabel` ubica los hints debajo del control para alinear inputs en grillas de 2 columnas.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA) · `npm test` (21 archivos, 61 tests).
- `node` (v26) importa `scripts/export-data.ts` sin errores.
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los 10 archivos UI tocados sin hallazgos (`[]`).

## Próximas tareas (`TASKS.md`)
- `TASK-02` (`feat/montaje-seven-percent`): montaje automático del 7% sobre importe del kit y garantía del 5%.
- `TASK-03` (`feat/brand-comerciarte-logo`): directorio `public/brand/` para `logo.svg` y rebranding a **ComerciArte SolarKit**.

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/wholesale-kit-pricing` y mergear a `main`.
2. Sincronizar Convex dev (`npx convex dev --once`) y desplegar a prod (`npx convex deploy`).
3. Editar los productos existentes marcados con "Sin precio mayorista" en Admin para asignarles su precio mayorista (mientras tanto usan su minorista sin fallos).
