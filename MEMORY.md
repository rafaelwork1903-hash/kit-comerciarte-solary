# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/montaje-seven-percent` (base: `main` en `8724c19`, PR #10 mergeado).
- **Estado:** `TASK-02` completada, auditada y refactorizada. Siguiente: `TASK-03` (`feat/brand-comerciarte-logo`, tras mergear `TASK-02` en `main`).
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-02` — `feat/montaje-seven-percent`)
- **Fuente única de cálculo (`convex/lib/pricing.ts`, `convex/orders.ts`):**
  - `MONTAJE_RATE = 0.07` (sobre importe neto del kit a mayorista) y `GARANTIA_RATE = 0.05` (sobre `netEquipmentSubtotal + montajeCost`, requiriendo montaje).
  - Centralizados `calculateKitExtrasPreview` (consumido por `calculateOrderTotals` y `KitSummaryPanel` sin duplicar fórmulas) e `isCurrentMontajeRateOrder` (evita etiquetar pedidos históricos de tarifa fija/tramos como `7%` en `AdminOrdersTab` y `MyOrdersPage`).
- **Limpieza real de código obsoleto y documentación viva:**
  - Eliminados `convex/settings.ts`, `convex/lib/kitPricingDb.ts`, `src/lib/data/settings.ts` y `AdminMontajeTab`; retirada la siembra muerta de `settings` en `convex/seed.ts`; comentadas `settings`, `kitPricing` y `vMontajeTier` como legacy en `convex/schema.ts`.
  - Actualizados `DESIGN.md`, `PRODUCT.md` y `AGENTS.md` (añadida **§15 Lecciones aprendidas y errores prohibidos** para futuros agentes).

## Reglas clave a recordar antes de la próxima tarea (`AGENTS.md §15`)
- Cero fórmulas de negocio en componentes UI o scripts; todo cálculo vive en `convex/lib/pricing.ts`.
- Validar datos históricos antes de aplicar etiquetas nuevas y ejecutar `git grep` al retirar código obsoleto.
- Cubrir con pruebas cada vista tocada (caso feliz, legados/históricos, errores y flujo offline) y sincronizar `DESIGN.md`/`PRODUCT.md`/`AGENTS.md`.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA) · `npm test` (21 archivos, 62 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los 7 archivos UI tocados sin hallazgos (`[]`).

## Próximas tareas (`TASKS.md`)
- `TASK-03` (`feat/brand-comerciarte-logo`): crear `public/brand/` para que el humano coloque `logo.svg`, e integrar logo + nombre **ComerciArte SolarKit**.

## ⚠️ NECESITA HUMANO:
1. Confirmar si el `5%` de garantía queda sobre `(kit mayorista + montaje 7%)` requiriendo montaje (implementación vigente) o si debe calcularse solo sobre el importe del kit.
2. Crear PR desde `feat/montaje-seven-percent` y mergear a `main`.
3. Sincronizar Convex dev (`npx convex dev --once`, regenera `convex/_generated/api.d.ts`) y desplegar prod (`npx convex deploy`).
4. Tener listo el logo de la empresa en SVG para colocarlo en `public/brand/logo.svg` al iniciar `TASK-03`.
