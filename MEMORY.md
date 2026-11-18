# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprints 1–4 (app completa dev): backend Convex (`dev:aware-setter-363`) + frontend PWA offline-first implementados en `feat/frontend-foundation`.
- Runtime y deps: Node `v26.13.1` LTS (`.nvmrc=26`), React 19.3, Vite 8.3, Tailwind 4.3, `vite-plugin-pwa@2.0.0`, React Router 8.5, Zustand 5.1, idb 8.0, `@fontsource-variable/public-sans@5.3.0`. `npm audit --omit=dev`: 0 vulnerabilidades.
- UI completa (`src/`): catálogo con filtros y fotos estudio, Kit Builder con cálculo wataje/montaje, checkout y cola offline `idb`, panel `/admin` completo (pedidos en vivo, CRUD inventario con fotos Convex Storage, ajuste montaje), y alternador modo oscuro/claro accesible (`ThemeToggle` + `themeStore`).
- Impeccable y calidad: dirección "Estándar E-commerce Solar"; tokens y paletas para modo claro y modo oscuro (WCAG AAA/AA) registrados en `DESIGN.md` y `.impeccable/design.json`; `impeccable detect` en verde (`[]`); 13 suites / 33 tests en verde (`npm test`), `npm run lint` y `npm run build` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` y `src/lib/convex.tsx` (protegida por ESLint `no-restricted-imports`).
- Tema dual: modo claro (daylight mist `#f3f4f6`/`#ffffff`) y modo oscuro (deep charcoal slate `#0b0f19`/`#131b2e`) con script anti-FOUC en `index.html` y persistencia en `localStorage`.
- Panel admin: implementado 100% en `/admin`. Solo requiere que la cuenta del dueño se promueva a `role: "admin"` en la tabla `users` de Convex.
- Offline-first: fuente Public Sans self-hosted + Workbox PWA (20 entries precache) + snapshots y cola `idb` con `clientOrderId` idempotente.

## Próximos pasos
1. Mergear rama `feat/frontend-foundation` a `main`.
2. Verificación en `npm run dev` con Google OAuth real, promoción de admin y pruebas en móvil.
3. Deploy de producción en Convex y Vercel.

## ⚠️ NECESITA HUMANO
- [ ] Mergear rama `feat/frontend-foundation` hacia `main`.
- [ ] Probar login Google en `npm run dev` y promover la cuenta de empresa a `role: "admin"` en dashboard `aware-setter-363` (tabla `users`).
- [ ] En tienda: probar modo avión en móvil (catálogo, armado de kit, encolado y auto-reenvío al reconectar).
- [ ] Producción: correr `npx convex deploy`, configurar `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, `SITE_URL` en Convex prod y `VITE_CONVEX_URL` de prod en Vercel (más Redirect URI `https://<prod>.convex.site/oauth/google/callback` en Google Cloud).
