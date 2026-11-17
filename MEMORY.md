# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprint: 0 — cimientos en curso.
- Última tarea completada: Impeccable instalada y obligatoria (AGENTS.md §4); PRODUCT.md generado con `impeccable init`; `.impeccable/config.json` con buildPath: code. Todo commit y pusheado en feat/impeccable-skill-setup.
- Rama activa: feat/impeccable-skill-setup (sin cambios pendientes).

## Decisiones clave (no repetir debates)
- Capa de datos aislada en src/lib/data/ — nunca importar convex/ en componentes.
- Auth: Convex Auth + Google OAuth. Perfil: nombre(Google), teléfono, CI (formulario wizard).
- Admin = 1 cuenta fija, role manual en BD. Resto: client.
- Offline-first: catálogo cacheado (PWA); pedidos en cola idb; confirmar requiere internet.
- El agente NUNCA corre `npx convex dev/deploy` ni mergea. Solo commit+push en rama feat/*.
- Impeccable es obligatoria en todo frontend (AGENTS.md §4); `.dsh/` y `.impeccable/config.local.json` van en .gitignore; `.impeccable/config.json` sí se versiona (config compartida del equipo).
- Plataforma: web (PWA, móvil primero). Stack: React 19 + Vite 8 + TS 6 + Tailwind 4 + Convex + Convex Auth (confirmado). Build path: code-first (confirmado). Sin compromisos de marca.
- DESIGN.md: el usuario eligió esperar a tener código antes de ejecutar `impeccable document` (seed mode declinado). Se re-ejecutará en scan mode una vez exista código fuente.

## Skill de diseño (AGENTS.md §4)
- Impeccable v4.9.1 instalada en `.dsh/skills/impeccable` (provider `dsh`, scope project). Doctor: sin drift.
- Reinstalar/actualizar: `npx impeccable update` o `npx impeccable install --providers=dsh --scope=project`.
- Pendiente: `impeccable document` → DESIGN.md (esperando a tener código).

## Próximos pasos
1. Scaffold Vite+React+TS, instalar deps exactas de AGENTS.md §3/§4.
2. Configurar Tailwind, vite-plugin-pwa básico.
3. Ejecutar `/impeccable document` en scan mode una vez haya código (extraer tokens reales).
4. (HUMANO) crear proyecto Convex y configurar Google OAuth.

## ⚠️ NECESITA HUMANO
- [ ] Credenciales Google OAuth (Client ID/Secret)
- [ ] Ejecutar `npx convex dev` la primera vez
- [ ] Crear proyecto en Vercel conectado al repo
- [ ] Node está en v24.12.0; AGENTS.md §3.1 exige 26 LTS antes del scaffold.
