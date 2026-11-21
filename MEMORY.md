# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/wholesale-kit-pricing` (base: `main` en `a2be50c`).
- **Estado:** `TASK-01` completada y verificada. Siguiente: `TASK-02` (`feat/montaje-seven-percent`, tras mergear `TASK-01` en `main`).
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-01` — `feat/wholesale-kit-pricing`)
- **Esquema e inventario (`convex/schema.ts`, `convex/products.ts`):** añadido `wholesalePrice: v.optional(v.number())` en `products` (con fallback a `price` para productos legados) y validado `0 <= wholesalePrice <= price` en `create` y `update`.
- **Descuento automático de Kit Solar (`convex/lib/pricing.ts`, `convex/orders.ts`):** eliminado el descuento manual del admin (`discountMode`/`discountValue` quedan opcionales solo en schema por compatibilidad). En un Kit Solar (`panel` + `inversor` + `batería`), `resolveWholesaleUnitPrice` aplica el precio mayorista por artículo, calculando `discount` (monto neto ahorrado) y `discountPercentage` (`%` respecto al subtotal minorista).
- **UI y privacidad (`AdminProductForm`, `AdminInventoryTab`, `ProductCard`, `KitSummaryPanel`, `MyOrdersPage`, `AdminOrdersTab`):** `wholesalePrice` es editable en admin, **nunca** se muestra en `ProductCard`, y el cliente ve su ahorro neto y porcentual al completar un Kit Solar.
- **Exportación y seed (`scripts/export-data.ts`, `convex/seed.ts`):** incluye `wholesale_price` y `discount_percentage`.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA) · `npm test` (18 archivos, 56 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sin hallazgos (`[]`).

## Próximas tareas (`TASKS.md`)
- `TASK-02` (`feat/montaje-seven-percent`): montaje automático del 7% sobre importe del kit y garantía del 5%.
- `TASK-03` (`feat/brand-comerciarte-logo`): directorio `public/brand/` para `logo.svg` y rebranding a **ComerciArte SolarKit**.

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/wholesale-kit-pricing` y mergear a `main`.
2. Sincronizar Convex dev (`npx convex dev --once`) y desplegar a prod (`npx convex deploy`).
3. Editar los productos existentes en el panel Admin para asignarles su precio mayorista (mientras no se editen, usan su precio minorista sin error).
