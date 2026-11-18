# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex Auth dual / Vercel).

## Estado actual
- Sprints 1–4 completos en `main`: backend Convex (`dev:aware-setter-363`) + frontend PWA offline-first + dual auth (Google OAuth + Password).
- Rama actual: `fix/build-typecheck`. Corregido fallo de typecheck estricto (`TS6133` variable no leída en tests) que detenía el comando `npm run build` en Vercel.
- Runtime y deps: Node `v26.13.1` LTS (`.nvmrc=26`), React 19.3, Vite 8.3, Tailwind 4.3, `vite-plugin-pwa@2.0.0`, React Router 8.5, Zustand 5.1, idb 8.0.
- Impeccable y calidad: tokens claros y oscuros en `DESIGN.md`; `impeccable detect` en verde (`[]`); 14 suites / 40 tests en verde (`npm test`), `npm run lint` y `npm run build` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` (protegida por ESLint `no-restricted-imports`).
- Dual Auth: Google OAuth + Email/Password autónomo sin servicios externos.
- Vercel deploy: SPA rewrites configurado en `vercel.json`, `VITE_CONVEX_URL` apunta a Convex dev/prod.

## Próximos pasos
1. Mergear PR de `fix/build-typecheck` a `main`.
2. Vercel redesplegará automáticamente `main` y el build pasará en verde.
3. Configurar `SITE_URL` en Convex con la URL de Vercel.

## ⚠️ NECESITA HUMANO
- [ ] Mergear rama `fix/build-typecheck` hacia `main` en GitHub.
- [ ] Configurar variable `SITE_URL` en Convex Dashboard con la URL final de Vercel.
- [ ] Probar la PWA en el dominio público de Vercel.
