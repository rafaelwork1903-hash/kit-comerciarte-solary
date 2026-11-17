# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprint: 1/2 — Backend desplegado en dev + cimientos frontend no-UI listos.
- Rama activa: `feat/frontend-foundation` (creada desde `main`).
- Convex dev desplegado: `rafaelwork1903/kit-comerciarte-solary` (`dev:aware-setter-363`, `AUTH_GOOGLE_CLIENT_ID/SECRET` OK, `seedCatalog`: 6 productos + montaje `$150` fijo).
- Frontend instalado y configurado: React 19.3, Vite 8.3, Tailwind 4.3, PWA 2.0, React Router 8.5 (navegación SPA `/admin` + `/`), Zustand 5.1, idb 8.0, lucide-react 1.74, date-fns 4.4, fake-indexeddb 6.2.8 (solo test). `npm audit`: 0 críticas/altas (4 moderadas en dev `workbox-build>glob/minimatch`).
- Capa aislada y offline lista: `src/lib/convex.tsx` + `src/lib/data/` (blindada por ESLint `no-restricted-imports`), `src/lib/offlineDb.ts`, `src/stores/kitStore.ts`, `src/hooks/useOnlineStatus.ts`, `useOfflineCatalogCache.ts`, `useOfflineQueue.ts`.
- Verificación: `npm run lint`, `npm run build` (TS), `npm test` (6 archivos / 16 tests) en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada: ningún componente importa de `convex/` o `@convex-dev/auth/*`; solo `@/lib/data` o `@/lib/convex`.
- Se añadió `react-router@^8.5.1` para rutas cliente/admin (`/admin` protegido) y compatibilidad con redirect OAuth/QR.
- Impeccable (`buildPath: "code"`): ronda `--scope direction --mode operate` (`seed:975076ea545b77d3`, asignado índice 5) esperando elección visual antes de escribir componentes UI y `DESIGN.md`.

## Próximos pasos
1. Cerrar elección de dirección visual con usuario (`impeccable serve-question`).
2. Registrar Surface Brief + construir UI cliente/kit/checkout/auth/admin + PWA icons + `vite build`.
3. Ejecutar `impeccable audit`/`detect` y documentar `DESIGN.md` + `.impeccable/design.json`.

## ⚠️ NECESITA HUMANO
- [ ] Elegir dirección visual en la página de decisión Impeccable abierta.
- [ ] Al promover admin por 1ra vez: cambiar `role: "admin"` en BD Convex tras iniciar sesión con Google.
- [ ] Para producción (Sprint 4): correr `npx convex deploy` y conectar Vercel con `VITE_CONVEX_URL` de prod y `SITE_URL`.
