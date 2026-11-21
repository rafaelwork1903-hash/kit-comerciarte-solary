# ComerciArte SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `feat/brand-comerciarte-logo` (base: `main` en `5169f1c`, PR #11 mergeado).
- **Estado:** Auditoría y corrección de `TASK-03` completada; `TASKS.md` eliminado al concluir las 3 tareas del plan.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Decisiones tomadas (`TASK-03` — auditoría y pulido)
- **Activos reales de marca sin duplicación (`public/brand/logo.svg`, `public/icons/icon.{svg,png}`):**
  - Eliminada la copia duplicada `public/brand/Recurso 26.svg` (precaché limpio con 22 entradas en Workbox).
  - Refactorizado `BrandLogo.tsx` para cargar los archivos reales mediante `<img src="/brand/logo.svg" />` (`variant="full"` sobre el token `--color-brand-plate`: `transparent` claro / `#f8fafc` oscuro) y `<img src="/icons/icon.svg" />` (`variant="header"`), eliminando el SVG inline duplicado, `data-logo-src` ficticio y el token CSS huérfano `--color-brand-accent`.
  - Corregidos favicon (`index.html`) y `manifest.icons` (`vite.config.ts`) para usar solo activos 1:1 (`/icons/icon.svg`, `icon-192.png`, `icon-512.png`) manteniendo `"brand/*.svg"` en `includeAssets`.
  - Regenerados `public/icons/icon-192.png` y `public/icons/icon-512.png` desde `public/icons/icon.svg` con margen seguro `maskable` (12%) y verificados visualmente.
- **Responsive móvil 360px y accesibilidad (`TopHeader.tsx`, `ConnectionStatusPill.tsx`, `ProfilePage.tsx`):**
  - Enlaces de navegación (`Pedidos`, `Admin`, `Cuenta`) con targets `44×44px` icon-only + `aria-label` debajo de `sm:`, y `ConnectionStatusPill` compacto sin badges duplicados ni desplazamiento de icono por `sr-only`.
  - Actualizado fallback de avatar en `ProfilePage.tsx` (`"C"`), sincronizados `DESIGN.md` / `AGENTS.md` (§15 ampliado con lecciones 8–10) y añadida cobertura en `TopHeader.test.tsx` + `ProfilePage.test.tsx`.

## Verificación local (en verde)
- `npm run lint` · `npm run build` (`tsc` + Convex + Vite PWA, 22 entradas precacheadas) · `npm test` (23 archivos, 68 tests).
- `.dsh/skills/impeccable/scripts/impeccable detect --json` sobre los archivos UI y CSS tocados sin hallazgos (`[]`).

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `feat/brand-comerciarte-logo` y mergear a `main`.
