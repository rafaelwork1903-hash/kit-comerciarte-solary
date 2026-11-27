# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 + Vite 8 + TypeScript 6 + Tailwind 4 (frontend) · Convex + Convex Auth (backend, OAuth Google) · Vercel (hosting) · PWA offline-first. Node 26 LTS como runtime.

## Users

Primario: cliente de la tienda de equipos fotovoltaicos, no técnico, dentro del local. Escanea un QR, abre el catálogo en su móvil y arma su kit viendo wataje y precio total, añade opción de montaje y confirma el pedido.
Secundario: admin = dueño de la tienda, cuenta fija, gestiona inventario (productos, fotos, stock, precios en tiempo real) y bandeja de pedidos en tiempo real.

## Product Purpose

PWA de catálogo fotovoltaico offline-first (**ComerciArte SolarKit**). Permite al cliente armar un kit sin conexión (solo confirmar el pedido requiere internet) y permite al dueño de la tienda mantener el inventario y los pedidos en tiempo real.

## Positioning

No determinado aún.

## Operating Context

Tienda física de equipos fotovoltaicos. El cliente escanea un QR en el local, navega el catálogo sin conexión gracias al Service Worker (vite-plugin-pwa), arma el kit y guarda pedidos pendientes en cola (idb) con reenvío automático al reconectar. El admin opera el CRUD de inventario con fotos, stock y precios, y atiende pedidos desde una bandeja en tiempo real.

## Capabilities and Constraints

Capacidades: catálogo de productos (nombre, marca, tipo panel/inversor/batería/controlador/accesorio o categoría personalizada, wataje, precio minorista visible y precio mayorista interno, stock, descripción, fotos, activo); reglas de accesorios por tipo de kit administrables en Convex según potencia del inversor y cantidad de paneles; kit builder con desglose de potencia por equipo, ahorro automático por precios mayoristas en Kits Solares (`panel` + `inversor` + `batería`), flujo secuencial condicionado (`Accesorios del kit → Montaje 7% → Garantía 5%`); formulario de checkout y perfil completo (nombre, teléfono, CI, dirección, tensión de vivienda 110V/220V); auth con Google OAuth y correo/contraseña; cuenta admin promovida manualmente en BD (una sola vez); PWA offline-first; bandeja de pedidos en tiempo real con cancelación y eliminación segura para el admin; vista detallada de pedido (`/pedidos/:orderId`) con impresión directa y exportación de factura en PDF A4 para el cliente titular y el administrador; alternador de tema claro/oscuro persistente y sincronizado con el sistema.

Restricciones: UI en español; código, commits y nombres de variable en inglés; autorización siempre en el backend (el frontend solo oculta UI); capa de datos aislada (los componentes nunca importan de `convex/`, todo pasa por `src/lib/data/`); Node 26 LTS (Node 20 prohibido; Node 24 solo como fallback documentado); toda decisión de frontend pasa por la skill Impeccable (tokens de DESIGN.md, nunca valores ad-hoc).

## Brand Commitments

Dirección visual estándar de catálogo e-commerce solar ("Estándar E-commerce Solar") aplicable de manera uniforme a las vistas de cliente y al panel de administración en modos claro y oscuro. Referentes de acabado y usabilidad definidos por el propietario: Mercado Libre / Amazon (catálogo claro, stock visible y filtros rápidos en móvil), Leroy Merlin / Home Depot (ficha técnica ordenada de equipos de energía y armador práctico) y Shopify POS / Tienda Nube (armado rápido en local, barra inferior fija de resumen y checkout directo). Lenguaje visual limpio y contrastado (tarjetas nítidas, cifras tabulares, acento azul de acción y verde de confirmación/estado en línea) con paletas adaptadas al fondo tanto en modo claro (daylight mist) como en modo oscuro (deep charcoal slate).

## Evidence on Hand

AGENTS.md en la raíz del repo (contexto de producto, stack, arquitectura, esquema BD, roadmap). MEMORY.md con estado del sprint. Skill Impeccable instalada en `.dsh/skills/impeccable`. Backend Convex v2 desplegado en `aware-setter-363` y cimientos de capa de datos y cola offline implementados en `src/`.

## Product Principles

1. Offline-first: el cliente arma el kit sin internet; solo confirmar el pedido requiere conexión.
2. Autorización siempre en el backend; el frontend solo oculta UI, nunca protege de verdad.
3. Capa de datos aislada: los componentes nunca importan de `convex/` ni usan `useQuery`/`useMutation` directamente.
4. UI en español; código, commits y nombres de variable en inglés.
5. Toda tarea de frontend pasa obligatoriamente por la skill Impeccable; la implementación usa los tokens de DESIGN.md, nunca valores ad-hoc.
