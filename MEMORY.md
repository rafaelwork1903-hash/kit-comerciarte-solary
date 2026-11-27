# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/kit-accessories-rules` (creada desde `main` en `4b83d33`, PR #14 mergeado).
- **Estado:** Tarea «Accesorios en pedidos de tipo kit» de `TASKS.md` implementada y verificada.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (Reglas de accesorios por tipo de kit y flujo secuencial)
- **Esquema, fuente única de cálculo y backend Convex (`convex/schema.ts`, `convex/lib/pricing.ts`, `convex/products.ts`, `convex/orders.ts`):**
  - Añadida tabla `kitAccessoryRules` (`name`, `description`, `minInverterWattage`, `maxInverterWattage`, `minPanels`, `maxPanels`, `items[{productId, qty}]`, `active`, índice `by_active`) e incluida en `convex/exportData.ts` y `scripts/export-data.ts`.
  - Añadidas en `convex/lib/pricing.ts` las funciones puras `calculateInverterWattage`, `doesAccessoryRuleMatchKit`, `resolveMatchingKitAccessories` y `areKitAccessoriesSatisfied`.
  - En `calculateOrderTotals` (y `kitStore.ts` / `KitSummaryPanel.tsx`), comentado el comportamiento previo que habilitaba montaje directo a cualquier kit sin accesorios y activada la regla secuencial: `montajeApplied = params.montaje && isKit && accessoriesApplied` y `garantiaApplied = montajeApplied && params.garantia === true`.
  - Añadidas queries/mutaciones en `convex/products.ts` (`listActiveKitAccessoryRules`, `listAllKitAccessoryRules`, `createKitAccessoryRule`, `updateKitAccessoryRule`, `toggleKitAccessoryRuleActive`, `removeKitAccessoryRule`) con `requireAdmin` y validación de rangos/ítems, expuestas en `src/lib/data/products.ts` y cacheadas offline en IndexedDB (`offlineDb.ts`, `useOfflineCatalogCache.ts`).
- **UI Admin y Cliente (`AdminKitAccessoriesTab.tsx`, `AdminPage.tsx`, `KitSummaryPanel.tsx`, `KitMobileDock.tsx`, `AdminOrdersTab.tsx`, `MyOrdersPage.tsx`, `OrderDetailPage.tsx`):**
  - Nueva pestaña **«Accesorios de kits»** en `/admin` para crear, editar, activar/desactivar y eliminar reglas con avisos semánticos (`Badge tone="warning"`) ante productos ocultos o sin stock.
  - En `KitSummaryPanel.tsx`, cuando el cliente arma un kit pero aún no agrega sus accesorios correspondientes (`!summary.accessoriesApplied`), no se ofrecen las casillas de montaje (`7%`) ni garantía (`5%`); al marcar los accesorios del kit se habilita montaje y, tras marcar montaje, garantía.
  - Los pedidos de kit con accesorios reflejan todos los ítems y el indicador `Accesorios incluidos` en bandeja admin, historial y factura/PDF.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA, 26 entradas precacheadas) · `npm test` (25 archivos, 75 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sin hallazgos (`[]`) y `AGENTS.md`, `PRODUCT.md`, `DESIGN.md` y `TASKS.md` sincronizados.

## ⚠️ NECESITA HUMANO:
1. Sincronizar el nuevo esquema (`kitAccessoryRules`) y funciones en Convex dev: `npx convex dev --once`.
2. Desplegar el esquema y funciones de Convex a producción al publicar el cambio: `npx convex deploy`.
3. Crear PR desde `feat/kit-accessories-rules` y mergear a `main`.
