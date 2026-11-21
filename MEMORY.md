# SolarKit — Memoria del proyecto

## Estado actual
- **Rama actual:** `docs/tasks-wholesale-montaje-brand` (base: `main` en `6e5b3e4`, PR #8 ya mergeado).
- **Estado:** Creado `TASKS.md` con las 3 próximas tareas secuenciales para ejecutar 1 por 1 en ramas independientes desde `main`.
- **Runtime:** Node `v26.13.1` LTS (`nvm use 26`).

## Próximas tareas (`TASKS.md`)
1. `TASK-01` (`feat/wholesale-kit-pricing`): precio mayorista en artículos (oculto en catálogo), descuento automático de Kit Solar y ahorro neto + porcentaje visible al cliente; quitar descuento manual del admin.
2. `TASK-02` (`feat/montaje-seven-percent`, tras mergear `TASK-01`): montaje automático del 7% sobre importe del kit, garantía mantenida en 5%, retirar configuración manual obsoleta de montaje/kits.
3. `TASK-03` (`feat/brand-comerciarte-logo`): crear `public/brand/` para que el humano coloque `logo.svg`, integrar logo en frontend/PWA y renombrar la app a **ComerciArte SolarKit**.

## Decisiones recientes
- PR #8 (`feat/admin-cancel-delete-orders`) mergeado en `main`: cancelación idempotente y eliminación de pedidos con reposición segura de stock.
- `TASKS.md` fija la regla estricta: 1 tarea = 1 rama desde `main` actualizado = 1 PR, con validaciones obligatorias de `AGENTS.md` e `impeccable`.

## Verificación local
- Sin cambios de código en esta rama (solo documentación `TASKS.md` y `MEMORY.md`).

## ⚠️ NECESITA HUMANO:
1. Crear PR desde `docs/tasks-wholesale-montaje-brand` y mergear a `main` para que las futuras ramas arranquen con `TASKS.md`.
2. Confirmar antes de `TASK-02` si el 5% de garantía sigue calculándose sobre `(kit mayorista + montaje 7%)` requiriendo montaje (como hoy) o solo sobre el importe del kit.
3. Tener listo el logo de la empresa en SVG para colocarlo en `public/brand/logo.svg` cuando se ejecute `TASK-03`.
