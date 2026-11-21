# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/admin-cancel-delete-orders` (base: `main` en `73587cb`)
- **Estado:** Cancelación y eliminación de pedidos por admin implementada y verificada; guía dev/prod lista.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`feat/admin-cancel-delete-orders`)
- **Estados de pedido:** `ActiveOrderStatus = "pendiente" | "atendido"`, `OrderStatus = ActiveOrderStatus | "cancelado"` (con `cancelledAt?: number`).
- **Devolución de stock segura:** helper compartido `restoreOrderStock` en `convex/orders.ts`.
  - `orders.cancel` es idempotente: devuelve stock una sola vez, guarda `status: "cancelado"` + `cancelledAt`, e impide volver a pendiente/atendido desde `updateStatus`.
  - `orders.remove` devuelve stock **solo si** `order.status !== "cancelado"` (evita doble devolución) e ignora productos ya borrados del inventario.
- **UI y exportación:** `OrderStatusBadge` compartido (`AdminOrdersTab` + `MyOrdersPage`), filtro `Cancelados`, confirmación inline en filas de pedido y soporte `cancelled_at` en `scripts/export-data.ts`.

## Verificación local (última corrida en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA) · `npm test` (18 archivos, 56 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect` sin hallazgos (`[]`).

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/admin-cancel-delete-orders` y mergear a `main`.
2. Sincronizar desarrollo local en Convex: `npx convex dev --once`.
3. Separar BD de Producción en Convex (actualmente Vercel y local comparten `dev:aware-setter-363`):
   - Crear/desplegar deployment de producción: `npx convex deploy`
   - Configurar variables en Convex Production (`AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, `SITE_URL`) vía Dashboard (`Production`) o `npx convex env set ... --prod`.
   - Agregar URI de redirección Google OAuth de producción: `https://<prod-deployment>.convex.site/oauth/google/callback`.
   - Promover admin en producción: `npx convex run --prod users:promoteInitialAdmin '{"email":"rafaelwork1903@gmail.com"}'`.
   - En Vercel -> Environment Variables: asignar `VITE_CONVEX_URL` (URL `.convex.cloud` de producción) solo al entorno **Production**, y dejar Preview/Development (y `.env.local`) apuntando a `https://aware-setter-363.convex.cloud`.
