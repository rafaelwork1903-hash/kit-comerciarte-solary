# AGENTS.md — ComerciArte SolarKit (Catálogo Fotovoltaico)

> Formato basado en [agents.md](https://agents.md): contexto directo para agentes de código, complementa el README (que sigue orientado a humanos).
> Ubicación: raíz del repo. Precedencia: gana el AGENTS.md más cercano al archivo editado; el prompt del usuario en el chat tiene prioridad sobre todo lo demás.
> Es documentación viva: actualízalo libremente cuando cambien decisiones del proyecto.

## 1. Resumen del proyecto
PWA para una tienda de equipos fotovoltaicos. Dos frentes:
- **Cliente:** escanea QR, abre catálogo offline-first, arma su kit (ve wataje y precio total), añade opción de montaje, confirma pedido.
- **Admin (1 cuenta fija de la empresa):** CRUD de inventario con fotos, stock y precios en tiempo real; bandeja de pedidos en tiempo real.

Stack: React 19 + Vite 8 + TypeScript 6 + Tailwind 4 (frontend) · Convex + Convex Auth (backend, OAuth Google) · Vercel (hosting) · PWA offline-first.

## 2. Comandos (setup, desarrollo y build)
```bash
# Runtime: usar SIEMPRE la LTS vigente (ver sección 3)
nvm install --lts && nvm use --lts

npm ci                 # instalar dependencias tal como están lockeadas
npm run dev            # dev server (verificación local, permitido)
npm run lint           # obligatorio antes de terminar cada tarea
npm run build          # obligatorio: debe compilar sin errores
npm test               # cuando exista la suite
npm outdated           # detectar dependencias atrasadas
npx npm-check-updates -u  # subir package.json a las últimas estables (con revisión)
npm audit              # tras cada actualización de dependencias
```
Los agentes ejecutan estos comandos y corrigen los fallos antes de dar por terminada la tarea.

## 3. Runtime y política de dependencias (NO NEGOCIABLE)
1. **Node siempre en la LTS más reciente vigente.** Verificado el 2026-11-16: Node 26 "Lithium" (Active LTS desde el 28-oct-2026). Node 20 llegó a EOL en abril de 2026 y está PROHIBIDO; Node 24 solo como fallback puntual (ver punto 6). Re-verificar siempre en https://nodejs.org/en/about/previous-releases antes de asumir.
2. Mantener `.nvmrc` y `"engines"` de `package.json` fijados al major LTS vigente (26) y actualizarlos cuando cambie la LTS.
3. **Las dependencias ya instaladas se actualizan; nunca se dejan en majors antiguos.** En el caso de ser actualizadas, se reparan los errores que generen los cambios de versiones. 
4. PROHIBIDO degradar una versión para "arreglar" un error: se corrige el código, no se retrocede. Solo se acepta quedar atrás por un bloqueo real, documentado en `MEMORY.md` como "⚠️ NECESITA HUMANO:" con el motivo.
5. Dependencia nueva solo si está mantenida y en versión estable actual; anotar el motivo en `MEMORY.md`. Correr `npm audit` después de cada actualización; vulnerabilidades críticas se corrigen en la misma tarea.
6. Nota de compatibilidad: el backend local de Convex puede rechazar Node 26 en "Node actions" (issue #645 de `convex/convex-backend`, 13-nov-2026). Si aparece ese error en desarrollo local, documentarlo en `MEMORY.md` y usar Node 24 LTS solo hasta que se resuelva.
7. Nunca trabajar directamente en main, siempre usar otra rama según la tarea realizada.
8. Referencia verificada el 2026-11-16 (esta tabla envejece: re-verificar en npm/nodejs.org al usarla):

| Paquete | Versión estable vigente |
| --- | --- |
| Node.js | 26 LTS ("Lithium") |
| React / react-dom | 19.3 |
| Vite | 8.x |
| TypeScript | 6.x |
| Tailwind CSS | 4.3 |
| Convex | 1.50 |
| Resto (zustand, idb, lucide-react, date-fns, vite-plugin-pwa…) | última estable publicada en npm |

## 4. Diseño UX/UI mediante la skill Impeccable (NO NEGOCIABLE)
**Toda tarea de frontend pasa obligatoriamente por la skill `impeccable`.** No es una recomendación ni un "si hace falta": es el único camino permitido para escribir o modificar UI. Nada de UI "a ojo".

### 4.0 Regla de activación (leer antes de tocar frontend)
1. **Invocar la skill `impeccable` con la herramienta `skill` al inicio de CUALQUIER tarea que toque frontend**, sin esperar a que el humano la nombre. Si la tarea toca UI, la skill se carga primero y sus directivas mandan.
2. Un "frontend" aquí es todo lo que el usuario ve o toca: componentes React, páginas, layout, estilos, Tailwind, tokens, copy de interfaz, estados vacíos/error/carga, formularios, accesibilidad, responsive, animaciones, iconos y la PWA. **Si hay duda, se carga la skill.**
3. En cada sesión, la skill corre su Setup (`.dsh/skills/impeccable/scripts/impeccable context`) una sola vez; seguir sus directivas y no repetirlo. Resolver el comando que corresponda (`init`, `document`, `critique`, `audit`, `polish`, `bolder`, `extract`, `harden`…) desde la tabla de comandos de la skill.
4. La skill decide el **modo** de la superficie (Persuade / Operate / Read / Experience). En ComerciArte SolarKit: catálogo y kit del cliente = **Operate**; panel admin = **Operate**. La expresión vive en el detalle preciso, no en el adorno.
5. **Ninguna tarea de UI se da por terminada** sin la pasada de `critique`/`audit` de la skill sobre lo implementado, y sin el detector si el hook automático no está activo:
   `.dsh/skills/impeccable/scripts/impeccable detect --json <archivos cambiados>`
6. Si la skill no carga o su motor falla, **detenerse y avisar** en vez de improvisar diseño, y anotarlo en `MEMORY.md`. Nunca sustituirla por criterio propio.

### 4.1 Instalación y mantenimiento
- Instalada: **Impeccable v4.9.1** en `.dsh/skills/impeccable` (provider `dsh`, scope `project`), motor v0.1.24.
- Reinstalar/actualizar: `npx impeccable install --providers=dsh --scope=project` · `npx impeccable update`.
- `.dsh/` está en `.gitignore`: es un artefacto reinstalable, no fuente del proyecto. Cada clon la reinstala con ese comando (el humano lo corre una vez por máquina).

### 4.2 Contexto de producto y sistema visual
1. **Antes de escribir el primer componente** (o al cambiar el alcance del producto), ejecutar el flujo de diseño de la skill para generar, según el contexto del proyecto:
   - `PRODUCT.md` (raíz del repo): audiencia (clientes de la tienda, no técnicos; admin = dueño de la tienda), tarea principal de cada frente y restricciones (offline-first, datos reales del inventario, UI en español, móvil primero).
   - `DESIGN.md` (raíz del repo): el sistema visual real — paleta, tipografía, espaciado, layout y componentes como tokens con reglas de uso (ej. `colors.action`, botón primario solo para la acción principal, foco visible para navegación por teclado, targets táctiles para uso en tienda).
2. **Antes de tocar cualquier UI**, releer `PRODUCT.md` y `DESIGN.md`. La implementación debe usar los tokens de `DESIGN.md`, nunca valores ad-hoc.
3. Comandos de Impeccable (ver la tabla completa de la skill):
   - `init` → crea/actualiza `PRODUCT.md` con el contexto del producto.
   - `document` → crea/actualiza `DESIGN.md` con el sistema visual vigente.
   - `critique` → revisa el diseño y recomienda por dónde empezar.
   - `audit` → revisa la implementación: accesibilidad, rendimiento, responsive, theming y anti-patrones.
   - `polish` / `bolder` → pasadas de refinamiento (jerarquía, espaciado, consistencia, interacción).
   - `extract` → consolida patrones repetidos en componentes compartidos.
4. Un cambio intencional de diseño se registra en `DESIGN.md` en la misma tarea. Los accidentes NO se convierten en regla: si el código se desvía del sistema, se corrige el código (o se actualiza el token si el cambio es intencional).
5. Si la skill no está instalada o no carga, reinstalarla con `npx impeccable install --providers=dsh --scope=project`; si aun así falla, **detener la tarea de UI**, anotar en `MEMORY.md` "⚠️ NECESITA HUMANO: revisar la skill Impeccable" y no improvisar diseño.
6. El modo de cada superficie lo fija la skill; no se inventa. Un cambio de modo se registra junto al brief de esa superficie.

## 5. Reglas de arquitectura (NO NEGOCIABLES)
1. **Capa de datos aislada:** los componentes NUNCA importan de `convex/` ni usan `useQuery`/`useMutation` directamente. Todo pasa por funciones en `src/lib/data/` (`getProducts()`, `createOrder()`…). Si se rompe esta regla, la migración futura a Postgres se vuelve imposible.
2. **Autorización en el backend:** toda mutación de `products.ts` verifica `role === "admin"` en Convex. El frontend solo oculta UI.
3. **Offline-first:** el cliente puede armar su kit sin internet. Solo confirmar el pedido requiere conexión. Catálogo cacheado con Service Worker (vite-plugin-pwa); pedidos pendientes en cola con `idb` y reenvío automático.
4. **Idioma:** UI en español. Código, commits y nombres de variable en inglés.

## 6. Estilo de código
- TypeScript en modo estricto; PROHIBIDO `any` (usar los tipos que genera el schema de Convex, `Doc<"products">`, etc.).
- Componentes funcionales + hooks; estado global con zustand solo cuando el estado local no alcanza.
- Tailwind utility-first; los valores de color, tipografía y espaciado provienen de los tokens de `DESIGN.md`.
- Componentes PascalCase, hooks `useXxx`, funciones de datos con verbo en inglés (`getProducts`, `createOrder`).

## 7. Testing
- Antes de terminar una tarea: `npm run lint`, `npm run build` y `npm test` (suite Vitest) en verde.
- La suite cubre backend Convex (`convex-test`), reglas puras de precios (`convex/lib/pricing.ts`), exportación Postgres (`scripts/export-data.ts`), cola y caché offline (`useOfflineQueue`, `useOfflineCatalogCache`, `offlineDb`), store (`kitStore`) y componentes UI de cliente y admin.
- Código nuevo o modificado llega con su test (caso feliz, casos borde, legados/históricos y errores); al mover o eliminar archivos, correr lint, build y tests.
- Verificación manual de la PWA: modo avión → catálogo navegable y kit armable (incluyendo cálculo offline de ahorro mayorista y montaje 7%); al reconectar → la cola reenvía el pedido.

## 8. Seguridad
- Autorización SIEMPRE en el backend (regla de arquitectura 2); el frontend solo oculta UI, nunca protege de verdad.
- PROHIBIDO commitear secrets, tokens o credenciales: viven solo en variables de entorno (Vercel / dashboard de Convex), configuradas por el humano.
- Si algo requiere credenciales, secrets o decisiones de negocio → escribir en `MEMORY.md` como "⚠️ NECESITA HUMANO:" y detener; no inventar.
- `npm audit` tras cada actualización de dependencias (ver sección 3).

## 9. Flujo de trabajo del agente (OBLIGATORIO)
1. **Leer `MEMORY.md` al inicio de cada sesión** (≤50 líneas, contiene el estado actual).
2. Si la tarea toca UI, **releer `PRODUCT.md` y `DESIGN.md`** antes de escribir código (sección 4).
3. Trabajar en una rama `feat/<descripcion-corta>` creada desde `main` actualizado.
4. **PROHIBIDO ejecutar comandos de migración o deploy:** `npx convex dev`, `npx convex deploy`, `vercel`, `npx convex import/export`. El humano los corre.
5. Sí permitido: `npm install`, `npm run dev` (para verificar), `npm run lint`, `npm run build`, `npm test` (si existe), `git add/commit/push`.
6. Al terminar una unidad de trabajo: commit con Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`) y push. **El humano crea el PR y mergea.** El agente NUNCA mergea ni toca `main` directamente.
7. **Actualizar `MEMORY.md`** (reescribirlo completo, nunca append) con: estado del sprint, decisiones tomadas, próximos pasos, comandos que el humano debe correr. Máximo 50 líneas.

## 10. Estructura de carpetas
```
PRODUCT.md          # Contexto de producto (lo genera impeccable init)
DESIGN.md           # Sistema de diseño y tokens (lo genera impeccable document)
MEMORY.md           # Estado del sprint, ≤50 líneas, lo reescribe el agente
.dsh/skills/        # Skill Impeccable instalada (gitignored, se reinstala por máquina)
convex/             # Backend: schema.ts, auth.ts, users.ts, products.ts, orders.ts, exportData.ts, seed.ts, lib/pricing.ts
src/
  lib/convex.ts        # Cliente Convex
  lib/data/            # ÚNICA puerta de datos (products.ts, orders.ts, user.ts)
  features/catalog/    # Vista cliente
  features/kit-builder/
  features/checkout/   # Formulario nombre/teléfono/CI + confirmación
  features/auth/
  features/admin/      # Panel admin (ruta /admin protegida por rol)
  components/ui/
  hooks/               # useOnlineStatus, useOfflineQueue
public/brand/          # Logo oficial de empresa (logo.svg + guía)
public/icons/          # Isotipo 1:1 (icon.svg) e iconos PNG PWA (192/512)
```

## 11. Esquema BD (convex/schema.ts)
- `users`: name, email, phone, ci, address, houseVoltage ("110"|"220"), role: "client"|"admin", profileCompleted, passwordHash, salt
- `products`: name, brand, type (sistema o categoría admin), wattage, price, wholesalePrice (opcional para legados; interno para Kits Solares), stock, description, photos: string[], active, inputVoltage, outputVoltage
- `orders`: userId, items[{productId, name, qty, unitPrice, type, wattage}], isKit, discount, discountPercentage, montaje, montajeCost, garantia, garantiaCost, subtotal, total, status: "pendiente"|"atendido"|"cancelado", createdAt, cancelledAt, clientOrderId, deliveryAddress, houseVoltage
- `categories`: label, hasWattage
- `kitAccessoryRules`: name, description, minInverterWattage, maxInverterWattage, minPanels, maxPanels, items[{productId, qty}], active
- `settings` y `kitPricing`: **tablas legadas** (ni leídas ni sembradas; conservadas en `schema.ts` y `exportData.ts` únicamente para no romper documentos históricos en dev/prod).

## 12. Auth
Convex Auth con proveedor Google OAuth. Cliente: botón "Continuar con Google". Tras login, si `profileCompleted === false`, formulario amigable (wizard, un campo por paso): nombre (prellenado de Google), teléfono, CI. Admin: la cuenta de la empresa se promueve a `role: "admin"` manualmente en la BD (una sola vez, lo hace el humano).

## 13. Roadmap (verificar progreso en MEMORY.md)
- S1 Cimientos: repo, Node 26 LTS + dependencias actualizadas, Convex, auth Google, schema, `PRODUCT.md` (`impeccable init`) y `DESIGN.md` (`impeccable document`), deploy Vercel, script export-data.ts
- S2 Catálogo offline: CRUD admin, vista cliente, PWA cache, filtros, `impeccable audit` de la UI
- S3 Kit + pedidos: kit builder, formulario, cola offline, bandeja admin en tiempo real
- S4 Pulido: montaje, estados, QR, prueba en tienda, pasadas finales `polish`/`bolder` + `audit`

## 14. Definición de "hecho" por tarea
Compila sin errores (`npm run build`) · lint y tests en verde · dependencias sin majors atrasados conocidos (sección 3) · respeta la sección 5 (arquitectura) · la UI pasó por la skill `impeccable` (§4: cargada al inicio, tokens de `DESIGN.md`, `critique`/`audit` + detector en verde) · documentación viva (`DESIGN.md`, `PRODUCT.md`, `AGENTS.md`) sincronizada si cambió el alcance o diseño · commit pusheado · `MEMORY.md` actualizado · anotado en `MEMORY.md` si el humano debe correr algún comando.

## 15. Lecciones aprendidas y errores prohibidos (revisión continua)
Reglas derivadas de errores reales detectados en auditorías de tareas anteriores. Cumplirlas desde el primer intento para evitar retrabajo:

1. **Fuente única de cálculo — PROHIBIDO duplicar fórmulas en UI o scripts:**
   - *Error cometido:* reescribir fórmulas de `discountPercentage`, `netEquipmentSubtotal = subtotal - discount`, `montajePreviewCost` y `garantiaPreviewCost` en `KitSummaryPanel.tsx`, `src/lib/format.ts` y `scripts/export-data.ts` (incluso con diferencias sutiles de redondeo con `Number.EPSILON`).
   - *Regla:* toda regla de negocio y cálculo numérico vive en `convex/lib/pricing.ts` (`calculateOrderTotals`, `calculateKitExtrasPreview`, `calculateDiscountPercentage`, `resolveDiscountPercentage`, `resolveWholesaleUnitPrice`, `isCurrentMontajeRateOrder`), se reexporta por `src/lib/data/types.ts` y se importa también desde `scripts/`. Los componentes React solo consumen resultados y formatean texto.
2. **Compatibilidad real con datos históricos — PROHIBIDO estampar etiquetas nuevas sobre registros antiguos:**
   - *Error cometido:* mostrar `"Montaje profesional incluido (7%)"` / `"Incluye montaje 7%"` en todos los pedidos históricos aunque su `montajeCost` viniera de tarifas fijas o tramos por paneles anteriores (ej. `$200` fijos sobre `$2,160` mostrados falsamente como `7%`).
   - *Regla:* al cambiar una regla de cálculo que afecta registros persistidos, validar si el documento cumple la regla vigente (`isCurrentMontajeRateOrder(order)`) antes de mostrar la etiqueta específica (`7%`); en caso contrario, mostrar una etiqueta neutra fiel al dato guardado.
3. **Visibilidad explícita de campos opcionales de migración — PROHIBIDO ocultar fallbacks silenciosos al admin:**
   - *Error cometido:* en `AdminInventoryTab`, cuando un producto legado tenía `wholesalePrice === undefined`, se mostraba el precio minorista como si fuera mayorista sin avisar al admin que faltaba configurarlo.
   - *Regla:* siempre que un campo sea opcional por retrocompatibilidad, mostrar al admin un indicador semántico claro (`Badge tone="warning"`) y un hint en edición hasta que complete el dato.
4. **Limpieza completa al retirar código obsoleto — PROHIBIDO dejar semillas, comentarios, copy o documentación desactualizada:**
   - *Error cometido:* al eliminar `settings`/`kitPricing`, quedó `convex/seed.ts` sembrando la tabla muerta `settings`, `convex/schema.ts` sin comentar `kitPricing`/`vMontajeTier` como legacy, JSDoc en `convex/orders.ts` y tests mencionando `panel-tiered montaje` / `settings`, y `DESIGN.md`/`PRODUCT.md`/`AGENTS.md` con pestañas y reglas ya eliminadas.
   - *Regla:* tras borrar o reemplazar una funcionalidad, ejecutar `git grep` por los términos viejos en `convex/`, `src/`, `scripts/`, `DESIGN.md`, `PRODUCT.md` y `AGENTS.md`, retirar semillas muertas y actualizar comentarios/docs en el mismo PR.
5. **Layout y contraste real en UI — revisar formularios y tokens antes de cerrar:**
   - *Error cometido:* `FieldLabel` colocaba `hint` al costado del `<label>` (desalineando inputs en grillas de 2 columnas con hints largos), faltaba `tabular-nums` en inputs numéricos, el recibo de checkout y el dock móvil no mostraban el ahorro del kit, y `MyOrdersPage` ocultaba el ahorro en texto gris sin tokens `success-bg`/`success-fg` ni montos de montaje/garantía en pedidos en cola.
   - *Regla:* verificar consistencia entre todas las vistas donde aparece un mismo dato (catálogo, kit, dock móvil, recibo checkout, pedidos en cola, pedidos confirmados, panel admin), poner `hint` debajo del input, usar `tabular-nums` en toda cifra/input numérico y respetar el emparejamiento de tokens de `DESIGN.md` (nunca mezclar `text-success-fg` sobre `bg-warning-bg`).
6. **Cobertura real de pruebas — PROHIBIDO marcar una tarea hecha sin probar cada criterio de aceptación y cada archivo UI tocado:**
   - *Error cometido:* omitir tests para vistas modificadas o creadas (`AdminProductForm`, `AdminInventoryTab`, `AdminPage`, `ProfilePage`), no actualizar `AdminOrdersTab.test.tsx` ni `MyOrdersPage.test.tsx` al cambiar la UI, verificar atributos falsos (`data-logo-src`) en lugar del recurso real, y dejar sin probar casos borde críticos (`wholesalePrice < 0`, bajar `price` debajo de `wholesalePrice`, pedidos legados/históricos, cálculo offline de 7% montaje).
   - *Regla:* revisar cada criterio de aceptación línea por línea y añadir pruebas reales que validen los elementos efectivos (`img[src]`, roles accesibles, caso feliz, caso histórico/legado, rechazo de validación y flujo offline).
7. **Archivos generados (`convex/_generated/`):**
   - Dado que `npx convex dev` está prohibido para agentes (§9.4), si una tarea elimina un módulo de `convex/`, actualizar únicamente los imports rotos en `convex/_generated/api.d.ts` para mantener `tsc` en verde y anotar `npx convex dev --once` en `MEMORY.md` bajo `⚠️ NECESITA HUMANO:`.
8. **Activos reales de marca y limpieza en `public/` — PROHIBIDO duplicar `<path>` SVG inline ni simular atributos:**
   - *Error cometido:* copiar 35+ líneas de `<path>` SVG inline dentro de `BrandLogo.tsx`, simular su carga con `data-logo-src="/brand/logo.svg"` sin leer nunca el archivo real (rompiendo la fuente única de verdad al reemplazar `public/brand/logo.svg`), dejar la copia duplicada con espacios `public/brand/Recurso 26.svg` (precacheadas ambas por Workbox) y crear un token CSS `--color-brand-accent` sin uso real tras corregir el componente.
   - *Regla:* cargar los activos reales mediante `<img src="/brand/logo.svg" />` y `<img src="/icons/icon.svg" />` (usando el token semántico `--color-brand-plate` en modo oscuro cuando un SVG tiene trazos oscuros fijos), eliminar archivos originales duplicados o con espacios en `public/` y no dejar tokens CSS huérfanos en `src/index.css`.
9. **Proporción 1:1 en favicon/PWA y regeneración de PNGs — PROHIBIDO usar un logo horizontal (5:1) como icono cuadrado ni dejar PNGs antiguos:**
   - *Error cometido:* apuntar `<link rel="icon">` (`index.html`) y `manifest.icons` (`vite.config.ts`) al logotipo horizontal `858×170` (`/brand/logo.svg`), y dejar `public/icons/icon-192.png` y `public/icons/icon-512.png` con el icono anterior sin regenerarlos ni avisar en `MEMORY.md`.
   - *Regla:* el favicon y `manifest.icons` deben usar exclusivamente activos cuadrados `1:1` (`/icons/icon.svg`, `icon-192.png`, `icon-512.png`), manteniendo `"brand/*.svg"` solo en `includeAssets` para precache offline. Al actualizar el isotipo, regenerar siempre `icon-192.png` y `icon-512.png` con margen seguro `maskable` e inspeccionarlos visualmente (o documentar la exportación pendiente bajo `⚠️ NECESITA HUMANO:` en `MEMORY.md`).
10. **Presupuesto real de ancho móvil (`360px`) en encabezados y badges compactos:**
    - *Error cometido:* ocultar solo la etiqueta `"Pedidos"` en móvil mientras `"Admin"` y `"Cuenta"` seguían mostrando texto en `TopHeader.tsx`, provocando desbordamiento para administradores y truncamiento severo de `"ComerciArte SolarKit"` a `360px`; duplicar el contador `pendingCount` en `ConnectionStatusPill` y `Pedidos` en móvil; y no prever que un `<span>` con `sr-only` dentro de un flex con `gap-1.5` desplaza visualmente el icono.
    - *Regla:* calcular el ancho exacto a `360px` para cliente y admin (con y sin badges pendientes); usar enlaces de `44×44px` (`min-h-11 min-w-11`) icon-only con `aria-label` explícito por debajo de `sm:`, evitar badges redundantes en móvil y aplicar `gap` únicamente en breakpoints donde el texto sea visible.
11. **Exportación Postgres completa al agregar nuevas tablas — PROHIBIDO leer una tabla en `scripts/export-data.ts` y descartarla antes de escribir:**
    - *Error cometido:* agregar `kitAccessoryRules` en `convex/exportData.ts` y en `loadSnapshotFromDir` de `scripts/export-data.ts`, pero olvidar normalizarla en `PostgresExportBundle` / `normalizeExportForPostgres`, omitir los archivos JSON en `main()` y no actualizar `scripts/export-data.test.ts`.
    - *Regla:* toda tabla nueva en `convex/schema.ts` debe recorrer el flujo completo (`exportData.ts` → `loadSnapshotFromDir` → `PostgresExportBundle` → `normalizeExportForPostgres` → escritura en `main()` → prueba en `scripts/export-data.test.ts`).
12. **Paridad de reglas entre vistas hermanas y limpieza de estado derivado en `kitStore`:**
    - *Error cometido:* filtrar productos inactivos de las reglas de accesorios únicamente en `KitSummaryPanel.tsx` mientras `KitMobileDock.tsx` pasaba reglas sin filtrar (mostrando totales y badges distintos en móvil); mantener `montaje: true`/`garantia: true` en `useKitStore` cuando una regla dejaba de cumplirse (re-activándolos solos al volver a marcar accesorios); y proponer un producto arbitrario `fallbackCatalogAccessories[0]` cuando ninguna regla coincidía.
    - *Regla:* compartir el filtrado de reglas mediante un único helper (`filterActiveAccessoryRules` + `resolveEffectiveAccessoryRules`) entre `convex/orders.ts`, `CatalogPage`, `KitSummaryPanel` y `KitMobileDock`; validar la elegibilidad con `areKitAccessoriesSatisfied` en las mutaciones del store; nunca inventar fallbacks arbitrarios `[0]` cuando no hay coincidencia de reglas; y mantener paridad entre factura HTML y PDF (`invoice.ts`).
13. **Integridad referencial de reglas y ergonomía real en formularios admin:**
    - *Error cometido:* permitir agregar equipos base (`panel`, `inversor`, `bateria`) como accesorios dentro de `kitAccessoryRules` (rompiendo el propio cálculo de wataje/paneles), permitir borrar productos referenciados por reglas en `products.remove`, mantener `selectedProductId` en estado inicial vacío si los productos llegan asíncronamente, borrar la fila completa al pulsar `Backspace` en un `<input type="number">` (`Number("") === 0`), y concentrar formulario + listado en un único archivo de ~900 líneas.
    - *Regla:* validar en backend que los accesorios de regla no sean tipos base (`!isCoreKitProductType`) y bloquear borrado de productos en uso (`PRODUCT_IN_USE`); derivar el valor por defecto de `<Select>` desde la lista viva; usar steppers `44×44px` (`- / qty / +`) en listas editables en lugar de borrar filas al vaciar un input numérico; y separar formularios complejos en su propio archivo (`AdminKitAccessoryRuleForm.tsx`).
