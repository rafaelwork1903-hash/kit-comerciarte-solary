# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `fix/reset-kit-options-on-qty-change` (creada desde `main` en `104863d`, PR #16 mergeado).
- **Estado:** Corrección implementada y verificada: al modificar cualquier cantidad dentro del pedido se desmarcan todas las opciones seleccionadas anteriormente.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (Desmarcar opciones al cambiar cantidades en el pedido)
- **Estado explícito de selección y reversión limpia (`src/stores/kitStore.ts`):**
  - Añadidos `accessoriesSelected` y `autoAddedAccessories` al estado persistido de `useKitStore` (con `merge` retrocompatible para borradores previos en `localStorage`).
  - Al ejecutar cualquier cambio real de cantidad (`addProduct`, `setQuantity`, `removeProduct`, o recorte de stock en `syncCatalogProducts`), `withResetKitOptions` desmarca `accessoriesSelected`, `montaje` y `garantia` en bloque (`false`).
  - Cuando se modifica un equipo base u otro artículo (ej. paneles, inversor, batería), se revierten automáticamente las cantidades auto-agregadas por la casilla de accesorios (`rollbackAutoAddedAccessories`) para no dejar accesorios desactualizados de reglas previas; cuando el cliente edita directamente la cantidad de un accesorio del kit, se conserva su edición mientras se desmarcan todas las opciones.
  - `syncCatalogProducts` conserva las opciones si una actualización reactiva de Convex no cambió cantidades ni invalidó las reglas.
- **Paridad UI y previsualización de costo (`KitSummaryPanel.tsx`, `KitMobileDock.tsx`):**
  - Ambos componentes consumen `accessoriesSelected` y lo pasan a `calculateKitSummary`, manteniendo total, badges (`+Accesorios`, `+Montaje`, `+Garantía`) y `CheckoutSection` estrictamente sincronizados.
  - La etiqueta de precio de accesorios calcula el faltante real (`missingAccessoriesCost`) usando `calculateKitItemsNetCost`, evitando mostrar `+` cuando los accesorios ya están en el pedido.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA, 26 entradas precacheadas) · `npm test` (25 archivos, 80 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los archivos UI tocados sin hallazgos (`[]`).

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `fix/reset-kit-options-on-qty-change` y mergear a `main` (sin cambios en backend Convex).
