# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/kit-accessories-rules` (creada desde `main` en `4b83d33`, PR #14 mergeado).
- **Estado:** Tarea «Accesorios en pedidos de tipo kit» de `TASKS.md` auditada, corregida y verificada.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (Reglas de accesorios por tipo de kit + auditoría)
- **Esquema, fuente única y backend Convex (`convex/schema.ts`, `convex/lib/pricing.ts`, `convex/products.ts`, `convex/orders.ts`):**
  - Tabla `kitAccessoryRules` (`by_active`) exportada por completo en `convex/exportData.ts` y `scripts/export-data.ts` (`kit_accessory_rules` + `kit_accessory_rule_items`).
  - Helpers puros en `convex/lib/pricing.ts`: `calculateInverterWattage`, `doesAccessoryRuleMatchKit`, `filterActiveAccessoryRules`, `calculateKitItemsNetCost`, `resolveMatchingKitAccessories` y `areKitAccessoriesSatisfied`; flujo secuencial `Accesorios → Montaje 7% → Garantía 5%` con la condición previa comentada como referencia.
  - CRUD admin en `convex/products.ts` (`requireAdmin`), rechazando categorías base (`panel`/`inversor`/`bateria`) como accesorios y bloqueando borrado de productos en uso por una regla (`PRODUCT_IN_USE`); `convex/orders.ts` deduplica lecturas y usa `filterActiveAccessoryRules`.
- **Store y UI Cliente/Admin (`kitStore.ts`, `CatalogPage.tsx`, `KitSummaryPanel.tsx`, `KitMobileDock.tsx`, `AdminKitAccessoryRuleForm.tsx`, `AdminKitAccessoriesTab.tsx`, `invoice.ts`):**
  - `resolveEffectiveAccessoryRules` sincroniza `CatalogPage`, `KitSummaryPanel` y `KitMobileDock` con el backend; mutaciones de `kitStore` limpian `montaje`/`garantia` al dejar de cumplirse las reglas; eliminado el fallback arbitrario `[0]` sin regla coincidente y listados todos los accesorios sin stock.
  - Extraído `AdminKitAccessoryRuleForm.tsx` desde `AdminKitAccessoriesTab.tsx` con selector filtrado a no-base, selección derivada reactiva y steppers `44×44px` (`- / qty / +`) que no borran filas al pulsar Backspace.
  - Paridad de `Accesorios incluidos` en bandeja admin, historial, vista detalle y PDF (`invoice.ts`); nuevas lecciones 11–13 documentadas en `AGENTS.md §15`.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA, 26 entradas precacheadas) · `npm test` (25 archivos, 79 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los archivos UI modificados sin hallazgos (`[]`).

## ⚠️ NECESITA HUMANO:
1. Sincronizar el nuevo esquema (`kitAccessoryRules`) y funciones en Convex dev: `npx convex dev --once`.
2. Desplegar el esquema y funciones de Convex a producción al publicar el cambio: `npx convex deploy`.
3. Crear PR desde `feat/kit-accessories-rules` y mergear a `main`.
