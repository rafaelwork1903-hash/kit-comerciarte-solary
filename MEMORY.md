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

## Próximos pasos
1. Scaffold Vite+React+TS, instalar deps exactas de AGENTS.md §4.
2. Configurar Tailwind, vite-plugin-pwa básico.
3. (HUMANO) crear proyecto Convex y configurar Google OAuth.

## ⚠️ NECESITA HUMANO
- [ ] Credenciales Google OAuth (Client ID/Secret)
- [ ] Ejecutar `npx convex dev` la primera vez
- [ ] Crear proyecto en Vercel conectado al repo
