# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex+Auth Google / Vercel).

## Estado actual
- Sprint: 0 — cimientos no iniciados.
- Última tarea completada: —
- Rama activa: —

## Decisiones clave (no repetir debates)
- Capa de datos aislada en src/lib/data/ — nunca importar convex/ en componentes.
- Auth: Convex Auth + Google OAuth. Perfil: nombre(Google), teléfono, CI (formulario wizard).
- Admin = 1 cuenta fija, role manual en BD. Resto: client.
- Offline-first: catálogo cacheado (PWA); pedidos en cola idb; confirmar requiere internet.
- El agente NUNCA corre `npx convex dev/deploy` ni mergea. Solo commit+push en rama feat/*.
- Dependencias: ver AGENTS.md §4. No agregar sin justificar aquí.

## Skill de diseño (AGENTS.md §4)
- Impeccable v4.9.1 instalada en `.dsh/skills/impeccable` (provider `dsh`, scope project).
  Reinstalar/actualizar: `npx impeccable update` o `npx impeccable install --providers=dsh --scope=project`.
- Verificada: motor v0.1.24 operativo (`scripts/impeccable context` → exit 0).
- Pendiente: `impeccable init` para generar PRODUCT.md (aún no existe).

## Próximos pasos
1. Ejecutar `/impeccable init` → PRODUCT.md, luego `document` → DESIGN.md.
2. Scaffold Vite+React+TS, instalar deps exactas de AGENTS.md §3/§4.
3. Configurar Tailwind, vite-plugin-pwa básico.
4. (HUMANO) crear proyecto Convex y configurar Google OAuth.

## ⚠️ NECESITA HUMANO
- [ ] Credenciales Google OAuth (Client ID/Secret)
- [ ] Ejecutar `npx convex dev` la primera vez
- [ ] Crear proyecto en Vercel conectado al repo
