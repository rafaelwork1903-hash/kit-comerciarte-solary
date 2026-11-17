# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprint: 0 — cimientos en curso.
- Última tarea completada: Impeccable instalada y obligatoria (AGENTS.md §4); PRODUCT.md generado con `impeccable init`; `.impeccable/config.json` con buildPath: code.
- Rama activa: feat/impeccable-skill-setup (commit pendiente de push).

## Decisiones clave (no repetir debates)
- Capa de datos aislada en src/lib/data/ — nunca importar convex/ en componentes.
- Auth: Convex Auth + Google OAuth. Perfil: nombre(Google), teléfono, CI (formulario wizard).
- Admin = 1 cuenta fija, role manual en BD. Resto: client.
- Offline-first: catálogo cacheado (PWA); pedidos en cola idb; confirmar requiere internet.
- El agente NUNCA corre `npx convex dev/deploy` ni mergea. Solo commit+push en rama feat/*.
- Impeccable es obligatoria en todo frontend (AGENTS.md §4); `.dsh/` y `.impeccable/config.local.json` van en .gitignore; `.impeccable/config.json` sí se versiona (config compartida del equipo).
- Plataforma: web (PWA, móvil primero). Stack: React 19 + Vite 8 + TS 6 + Tailwind 4 + Convex + Convex Auth (confirmado). Build path: code-first (confirmado). Sin compromisos de marca.

## Skill de diseño (AGENTS.md §4)
- Impeccable v4.9.1 instalada en `.dsh/skills/impeccable` (provider `dsh`, scope project). Doctor: sin drift.
- Reinstalar/actualizar: `npx impeccable update` o `npx impeccable install --providers=dsh --scope=project`.
- Pendiente: `impeccable document` → DESIGN.md (no existe aún).

## Próximos pasos
1. Ejecutar `/impeccable document` → DESIGN.md (sistema visual y tokens).
2. Scaffold Vite+React+TS, instalar deps exactas de AGENTS.md §3/§4.
3. Configurar Tailwind, vite-plugin-pwa básico.
4. (HUMANO) crear proyecto Convex y configurar Google OAuth.

## ⚠️ NECESITA HUMANO
- [ ] Credenciales Google OAuth (Client ID/Secret)
- [ ] Ejecutar `npx convex dev` la primera vez
- [ ] Crear proyecto en Vercel conectado al repo
- [ ] Node está en v24.12.0; AGENTS.md §3.1 exige 26 LTS antes del scaffold.
