# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/brand-comerciarte-logo` (base: `main` en `5169f1c`, PR #11 mergeado).
- **Estado:** `TASK-01`, `TASK-02` y `TASK-03` de `TASKS.md` completadas y verificadas.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-03` — `feat/brand-comerciarte-logo`)
- **Activos SVG (`public/brand/Recurso 26.svg`, `public/brand/logo.svg`, `public/icons/icon.svg`):**
  - Estandarizada la copia canónica `public/brand/logo.svg` a partir de `Recurso 26.svg` y actualizado `public/icons/icon.svg` con el isotipo circular oficial (`#a7ad2a`).
  - Añadido `"brand/*.svg"` a `VitePWA.includeAssets` y `/brand/logo.svg` a `manifest.icons` para precache offline.
- **Componente `BrandLogo` y contraste claro/oscuro (`src/components/ui/BrandLogo.tsx`, `src/index.css`):**
  - Definido el token `--color-brand-accent: #a7ad2a` en `@theme` y registrado en `DESIGN.md`.
  - `BrandLogo` adapta los trazos tipográficos del logotipo a `currentColor` (`--color-ink`) logrando contraste WCAG AAA en modo claro y oscuro, con variante compacta `"header"` (`TopHeader.tsx`) y completa `"full"` (`AuthSection.tsx`).
- **Rebranding a ComerciArte SolarKit:**
  - Actualizados `TopHeader.tsx`, `AuthSection.tsx`, `ProfilePage.tsx`, `index.html`, `vite.config.ts`, `DESIGN.md`, `PRODUCT.md` y `AGENTS.md`.
  - Añadida suite de pruebas `src/components/layout/TopHeader.test.tsx`.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA con 24 entradas precacheadas) · `npm test` (22 archivos, 65 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los archivos UI y CSS tocados sin hallazgos (`[]`).

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/brand-comerciarte-logo` y mergear a `main`.
