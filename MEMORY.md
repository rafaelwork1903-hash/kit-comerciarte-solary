# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprint: 1 — Cimientos backend completados.
- Rama activa: `feat/convex-backend` (creada desde `main`).
- Runtime y deps: Node `v26.13.1` LTS (`.nvmrc=26`), `convex@1.50.0`, `@convex-dev/auth@2.0.0`, `vitest@5.1.0`, `convex-test@0.0.71`, `eslint@10.15.0`, `typescript@6.0.3` (`typescript-eslint@8.73.0` exige `<6.1.0`, TS 7.0.2 omitido). `npm audit`: 0 vulnerabilidades.
- Backend creado en `convex/`: `convex.config.ts` (componentes `auth` + `authGoogle` v2), `auth.config.ts`, `auth.ts`, `schema.ts`, `users.ts`, `products.ts` (+ storage URLs), `orders.ts` (precios, montaje, stock e idempotencia `clientOrderId` en servidor), `settings.ts`, `seed.ts`, `exportData.ts`, `lib/auth.ts`, `lib/pricing.ts`.
- Migración: `scripts/export-data.ts` (ejecutable directo con Node 26). Tests: 3 suites / 10 tests en verde (`convex-test` + Vitest).

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` — nunca importar `convex/` en componentes.
- Auth v2 (`@convex-dev/auth@2.0.0`): usa `convex.config.ts` con `auth` y `authGoogle` (`httpPrefix: "/oauth/google"`). Perfil wizard tras login (`profileCompleted`).
- Admin = 1 cuenta fija, promovida manualmente en BD (`role: "admin"` o `internal.users.setUserRole`).
- `orders.create` valida perfil completo, descuenta `stock` atómicamente y usa `clientOrderId` opcional para idempotencia de cola offline.
- `convex/_generated/` generado con stubs de código local; `npx convex dev` lo regenerará con el deployment real.
- `DESIGN.md`: pendiente ejecutar `impeccable document` antes de escribir componentes UI (AGENTS.md §4).

## Próximos pasos
1. Crear `src/lib/convex.ts` y `src/lib/data/` (capa de datos aislada).
2. Scaffold frontend (`vite@8`, `@tailwindcss/vite@4`, `vite-plugin-pwa@2`, `zustand`, `idb`, `lucide-react`, `date-fns`) + `impeccable document` → `DESIGN.md`.
3. Implementar UI cliente/admin pasando por `impeccable` (`critique`/`audit` + `detect`).

## ⚠️ NECESITA HUMANO
- [ ] Crear proyecto Convex y correr `npx convex dev` la primera vez (regenera `convex/_generated/` y crea `.env.local` con `VITE_CONVEX_URL`).
- [ ] Configurar Google OAuth en Convex: `npx convex env set AUTH_GOOGLE_CLIENT_ID ...`, `AUTH_GOOGLE_CLIENT_SECRET ...` y `SITE_URL` (opcional). Redirect URI en Google Cloud: `https://<deployment>.convex.site/oauth/google/callback`.
- [ ] Opcional: correr `npx convex run seed:seedCatalog` tras el primer `npx convex dev`.
- [ ] Promover cuenta admin en BD (`role: "admin"`).
- [ ] Crear proyecto en Vercel conectado al repo y mergear PR de `feat/convex-backend` a `main`.
