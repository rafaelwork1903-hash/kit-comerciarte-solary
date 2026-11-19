# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex Auth dual / Vercel).

## Estado actual
- Rama actual: `feat/kits-pricing-profile` (creada desde `main` actualizado, auditada y refactorizada).
- Potencia por equipo y categorías dinámicas: desglose de potencia (`W`/`kW`) por equipo en el pedido; categorías sin wataje (accesorios, estructuras) y `AdminCategoryManager` dedicado para CRUD de categorías (`categories`).
- Reglas de Kit Solar (`panel` + `inversor` + `bateria`): etiqueta `Kit solar` en bandeja admin, resumen y pedidos; montaje exclusivo de kits calculado por rangos de paneles (`kitPricing.montajeTiers` + `montajeOverflowPrice`); descuento de kit configurable (`porcentaje`/`fijo`); garantía extendida del 5% seleccionable únicamente con montaje.
- Datos eléctricos y bloqueo 220V/110V: perfil en 4 pasos con selección explícita de `houseVoltage` (`"110"`/`"220"`) y `address`; inversores con `inputVoltage` y `outputVoltage`; bloqueo en frontend y backend con explicación exacta (carga, salida o ambos).
- Código limpio y DRY: errores centralizados en `src/lib/errors.ts`, formateo en `src/lib/format.ts` derivado de `SYSTEM_CATEGORIES`, `loadKitPricing` compartido en `convex/lib/kitPricingDb.ts`, `mintPasswordSession` en `convex/auth.ts`, `export-data.ts` actualizado.
- Calidad: `impeccable detect` en verde (`[]`); 18 suites / 53 tests en verde (`npm test`), `npm run lint`, `npm run build` y `npm audit --omit=dev` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` y lógica pura compartida en `convex/lib/pricing.ts`.
- Compatibilidad de esquema: tablas `kitPricing` y `categories` añadidas manteniendo `settings` y campos opcionales en `orders`/`users`/`products`.

## Próximos pasos
1. Sincronizar funciones y esquema en Convex (`npx convex dev --once`).
2. Mergear PR de `feat/kits-pricing-profile` a `main`.
3. Desactivar Deployment Protection (Vercel Authentication) en Vercel.

## ⚠️ NECESITA HUMANO
- [ ] En terminal: correr `npx convex dev --once` para subir el esquema y funciones a Convex.
- [ ] En GitHub: mergear PR de `feat/kits-pricing-profile` hacia `main`.
- [ ] En Vercel Dashboard (Project > Settings > Deployment Protection): cambiar **Vercel Authentication** a **Disabled** y guardar.
