# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprints 1–4 (app completa dev): backend Convex (`dev:aware-setter-363`) + frontend PWA offline-first implementados en `feat/frontend-foundation`.
- Runtime y deps: Node `v26.13.1` LTS (`.nvmrc=26`), React 19.3, Vite 8.3, Tailwind 4.3, `vite-plugin-pwa@2.0.0`, React Router 8.5, Zustand 5.1, idb 8.0, `@fontsource-variable/public-sans@5.3.0`. `npm audit --omit=dev`: 0 vulnerabilidades.
- UI implementada (`src/`): catálogo con filtros URL (`?categoria=`), búsqueda, fotos estudio precacheadas (`public/catalog/*.jpg`), Kit Builder con wataje/montaje (`KitSummaryPanel`, `KitMobileDock`), Google OAuth + wizard 3 pasos (`ProfileWizard`), pedidos + cola `idb` (`MyOrdersPage`), panel `/admin` (pedidos en vivo, CRUD inventario + upload storage, ajuste montaje), 404 y `vercel.json`.
- Impeccable y calidad: dirección canon "Estándar E-commerce Solar" registrada en `PRODUCT.md`; `DESIGN.md` + `.impeccable/design.json` generados; Finish Reviewer `disposition: ship` (reemplazo inline `self`/`degraded`); `impeccable detect` limpio (`[]`); 5 rasters con procedencia (`embed-prompt --scan public` = 0 faltantes); 11 suites / 24 tests + `lint` + `build` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` y `src/lib/convex.tsx` (protegida por ESLint `no-restricted-imports`).
- Compromiso visual en `PRODUCT.md`: estética estándar luminosa (`#f3f4f6`/`#ffffff`/`#2563eb`/`#15803d` WCAG AA) estilo Mercado Libre / Leroy Merlin / Shopify POS para cliente y admin.
- Offline-first: fuente Public Sans self-hosted + Workbox PWA (20 entries precache) + snapshots y cola `idb` con `clientOrderId` idempotente.

## Próximos pasos
1. Mergear PR de `feat/frontend-foundation` a `main`.
2. Verificación manual con Google OAuth real, promoción admin, pruebas en móvil/offline y generación de QR.
3. Deploy de producción en Convex y Vercel.

## ⚠️ NECESITA HUMANO
- [ ] Revisar y mergear PR de `feat/frontend-foundation` hacia `main`.
- [ ] Probar login Google en `npm run dev` y promover la cuenta de empresa a `role: "admin"` en dashboard `aware-setter-363`.
- [ ] En tienda: probar modo avión en móvil (catálogo, armado de kit, encolado y auto-reenvío al reconectar).
- [ ] Producción: correr `npx convex deploy`, configurar `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, `SITE_URL` en Convex prod y `VITE_CONVEX_URL` de prod en Vercel (más Redirect URI `https://<prod>.convex.site/oauth/google/callback` en Google Cloud).
