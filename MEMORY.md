# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/montaje-seven-percent` (base: `main` en `8724c19`, PR #10 mergeado).
- **Estado:** `TASK-02` completada y verificada. Siguiente: `TASK-03` (`feat/brand-comerciarte-logo`, tras mergear `TASK-02` en `main`).
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-02` — `feat/montaje-seven-percent`)
- **Montaje automático del 7% y garantía del 5% (`convex/lib/pricing.ts`, `convex/orders.ts`):**
  - `MONTAJE_RATE = 0.07` y `GARANTIA_RATE = 0.05` con helpers puros `calculateMontajeCost(netEquipmentSubtotal)` y `calculateGarantiaCost(kitWithMontajeTotal)`.
  - Cuando el pedido es Kit Solar (`panel` + `inversor` + `batería`), el montaje suma el `7%` sobre el importe neto del kit (`subtotal - discount`, a precios mayoristas) y la garantía añade el `5%` sobre `(importe neto del kit + montaje)`.
- **Limpieza de código obsoleto y compatibilidad BD:**
  - Eliminados `convex/settings.ts`, `convex/lib/kitPricingDb.ts`, `src/lib/data/settings.ts`, `AdminMontajeTab.tsx` y su test, y simplificados `useOfflineCatalogCache`, `offlineDb`, `kitStore` y `AdminPage`.
  - Conservadas las definiciones de tablas legadas `settings` y `kitPricing` en `convex/schema.ts` y `scripts/export-data.ts` para no romper documentos existentes en Convex dev/prod.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA) · `npm test` (20 archivos, 60 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los 7 archivos UI tocados sin hallazgos (`[]`).

## Próximas tareas (`TASKS.md`)
- `TASK-03` (`feat/brand-comerciarte-logo`): crear `public/brand/` para que el humano coloque `logo.svg`, e integrar logo + nombre **ComerciArte SolarKit**.

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/montaje-seven-percent` y mergear a `main`.
2. Sincronizar Convex dev (`npx convex dev --once`) y desplegar a prod (`npx convex deploy`).
3. Tener listo el logo de la empresa en SVG para colocarlo en `public/brand/logo.svg` al iniciar `TASK-03`.
