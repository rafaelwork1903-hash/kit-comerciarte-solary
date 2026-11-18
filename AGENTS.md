# AGENTS.md — SolarKit (Catálogo Fotovoltaico)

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
4. La skill decide el **modo** de la superficie (Persuade / Operate / Read / Experience). En SolarKit: catálogo y kit del cliente = **Operate**; panel admin = **Operate**. La expresión vive en el detalle preciso, no en el adorno.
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
- Antes de terminar una tarea: `npm run lint` y `npm run build` en verde, y `npm test` cuando exista la suite.
- El proyecto aún no tiene suite; al introducirla se recomienda Vitest, cubriendo al menos: cola offline (`useOfflineQueue`), cálculo de totales del kit (subtotal, montaje fijo/porcentaje) y guard de rol admin en mutaciones.
- Código nuevo o modificado llega con su test; al mover archivos, correr lint y tests.
- Verificación manual de la PWA: modo avión → catálogo navegable y kit armable; al reconectar → la cola reenvía el pedido.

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
convex/             # Backend: schema.ts, auth.ts, users.ts, products.ts, orders.ts, settings.ts, seed.ts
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
public/icons/          # Iconos PWA
```

## 11. Esquema BD (convex/schema.ts)
- `users`: name, email (de Google), phone, ci, role: "client"|"admin", profileCompleted: boolean
- `products`: name, brand, type: "panel"|"inversor"|"bateria"|"controlador"|"accesorio", wattage, price, stock, description, photos: string[], active
- `orders`: userId, items[{productId, name, qty, unitPrice}], montaje: boolean, montajeCost, subtotal, total, status: "pendiente"|"atendido", createdAt
- `settings`: key "montaje", mode "fijo"|"porcentaje", value

## 12. Auth
Convex Auth con proveedor Google OAuth. Cliente: botón "Continuar con Google". Tras login, si `profileCompleted === false`, formulario amigable (wizard, un campo por paso): nombre (prellenado de Google), teléfono, CI. Admin: la cuenta de la empresa se promueve a `role: "admin"` manualmente en la BD (una sola vez, lo hace el humano).

## 13. Roadmap (verificar progreso en MEMORY.md)
- S1 Cimientos: repo, Node 26 LTS + dependencias actualizadas, Convex, auth Google, schema, `PRODUCT.md` (`impeccable init`) y `DESIGN.md` (`impeccable document`), deploy Vercel, script export-data.ts
- S2 Catálogo offline: CRUD admin, vista cliente, PWA cache, filtros, `impeccable audit` de la UI
- S3 Kit + pedidos: kit builder, formulario, cola offline, bandeja admin en tiempo real
- S4 Pulido: montaje, estados, QR, prueba en tienda, pasadas finales `polish`/`bolder` + `audit`

## 14. Definición de "hecho" por tarea
Compila sin errores (`npm run build`) · lint y tests en verde · dependencias sin majors atrasados conocidos (sección 3) · respeta la sección 5 (arquitectura) · la UI pasó por la skill `impeccable` (§4: cargada al inicio, tokens de `DESIGN.md`, `critique`/`audit` + detector en verde) · commit pusheado · `MEMORY.md` actualizado · anotado en `MEMORY.md` si el humano debe correr algún comando.
v