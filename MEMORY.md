# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/order-invoice-pdf` (creada desde `main` en `978612c`, PR #12 mergeado).
- **Estado:** Vista de detalle y factura de pedido (`/pedidos/:orderId`) con impresión directa y exportación en PDF implementada y verificada.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (Factura imprimible y PDF de pedidos)
- **Backend y capa de datos aislada (`convex/orders.ts`, `src/lib/data/orders.ts`):**
  - Añadida query `orders.getById` con autorización estricta en servidor: devuelve el pedido enriquecido con `customer` únicamente al cliente titular (`order.userId === viewer._id`) o a un `admin`; devuelve `null` ante sesiones anónimas, IDs inválidos (`normalizeId`) u otros clientes.
  - Expuesto `useOrderById(orderId, enabled)` en `src/lib/data/orders.ts`.
- **Vista de detalle `/pedidos/:orderId`, impresión y PDF (`OrderDetailPage.tsx`, `invoice.ts`, `index.css`):**
  - `buildOrderInvoiceModel` unifica los datos de la vista HTML/impresión y del PDF usando `calculateKitExtrasPreview`, `resolveDiscountPercentage` e `isCurrentMontajeRateOrder` (`convex/lib/pricing.ts`) sin duplicar fórmulas y respetando pedidos históricos de montaje fijo vs `7%`.
  - **Imprimir factura:** `printOrderInvoice` sugiere `Factura-SK-YYYY-XXXXXX` en `document.title` y `@media print` oculta `.no-print` y fuerza tokens de papel claro (`#ffffff` / `#111827`) incluso desde modo oscuro.
  - **Exportar PDF:** carga diferida (`import("jspdf")`) para generar y descargar un PDF vectorial A4 multipágina con `/brand/logo.svg`, cliente, tensión/dirección, tabla con wataje, ahorro mayorista, montaje, garantía y total USD.
  - Accesos directos añadidos en `MyOrdersPage.tsx` (`Ver detalle y factura`), `AdminOrdersTab.tsx` (`Ver factura`) y recibo online de `CheckoutSection.tsx` (`Ver factura / PDF`).
- **Dependencias (`AGENTS.md §3.5`):**
  - Añadida `jspdf@4.2.1` (estable vigente, 0 vulnerabilidades propias). `npm audit` reporta solo 4 avisos moderados preexistentes de desarrollo en `vite-plugin-pwa -> workbox-build -> glob` (no corregibles sin degradar `vite-plugin-pwa` a major v1, prohibido por `§3.4`).

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA, 26 entradas precacheadas) · `npm test` (24 archivos, 72 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sin hallazgos (`[]`) y `PRODUCT.md` + `DESIGN.md` sincronizados.

## ⚠️ NECESITA HUMANO:
1. Sincronizar la nueva query `orders:getById` en Convex dev: `npx convex dev --once`.
2. Desplegar funciones Convex a producción al publicar el cambio: `npx convex deploy`.
3. Crear PR desde `feat/order-invoice-pdf` y mergear a `main`.
