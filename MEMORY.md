# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex Auth dual / Vercel).

## Estado actual
- Rama actual: `feat/kits-pricing-profile` (creada desde `main` actualizado).
- Potencia por equipo y categorías dinámicas: desglose de potencia (`W`/`kW`) por cada equipo en el pedido; soporte de categorías sin wataje (accesorios, estructuras) y CRUD admin de nuevas categorías (`categories`).
- Reglas de Kit Solar (`panel` + `inversor` + `bateria`): etiqueta `Kit solar` en bandeja admin, resumen y pedidos; montaje disponible solo en kits y calculado por rangos de cantidad de paneles (`kitPricing.montajeTiers` + `montajeOverflowPrice`); descuento de kit configurable (`porcentaje` o `fijo`); garantía extendida del 5% seleccionable únicamente al incluir montaje.
- Datos eléctricos y bloqueo 220V/110V: perfil del cliente en 4 pasos (`name`, `phone`, `ci`, `address`, `houseVoltage` `"110"`/`"220"`); inversores con `inputVoltage` (carga) y `outputVoltage` (salida); bloqueo automático en frontend y backend con mensaje explicativo si vivienda es `110 V` e inversor requiere `220 V`.
- Mensajes de error legibles: mapeo amigable en español (`formatAuthErrorMessage` y `extractConvexErrorMessage`).
- Calidad: `impeccable detect` en verde (`[]`); 14 suites / 47 tests en verde (`npm test`), `npm run lint` y `npm run build` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` y lógica pura compartida en `convex/lib/pricing.ts`.
- Compatibilidad de esquema: tablas `kitPricing` y `categories` añadidas manteniendo `settings` y campos opcionales en `orders`/`users`/`products` para migración sin fricción.

## Próximos pasos
1. Sincronizar funciones y esquema en Convex (`npx convex dev --once`).
2. Mergear PR de `feat/kits-pricing-profile` a `main`.
3. Desactivar Deployment Protection (Vercel Authentication) en Vercel para acceso público de clientes.

## ⚠️ NECESITA HUMANO
- [ ] En terminal: correr `npx convex dev --once` para subir el nuevo esquema (`kitPricing`, `categories`, voltajes) a Convex.
- [ ] En GitHub: mergear PR de `feat/kits-pricing-profile` hacia `main`.
- [ ] En Vercel Dashboard (Project > Settings > Deployment Protection): cambiar **Vercel Authentication** a **Disabled** y guardar, además de compartir el dominio público de producción.
