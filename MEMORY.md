# MEMORY.md — Estado del proyecto (máx. 50 líneas, reescribir completo al actualizar)

## Proyecto
SolarKit: PWA catálogo fotovoltaico (React+Vite+TS+Tailwind / Convex Auth dual: Google OAuth + Email/Password / Vercel).

## Estado actual
- Sprints 1–4 completos: backend Convex (`dev:aware-setter-363`) + frontend PWA offline-first en `main`.
- Rama actual: `feat/password-auth`. Implementado inicio de sesión y registro directo con correo y contraseña (PBKDF2 Web Crypto, 100k iteraciones SHA-256 con salt aleatorio en Convex `users`, minting de sesión con `_internal_dangerous_signIn` y tokens compatibles con Convex Auth).
- UI unificada en `AuthSection` (Google OAuth + alternador accesible iniciar sesión / crear cuenta) integrada en `/perfil`, `/admin`, checkout y `/pedidos`.
- Runtime y deps: Node `v26.13.1` LTS (`.nvmrc=26`), React 19.3, Vite 8.3, Tailwind 4.3, `vite-plugin-pwa@2.0.0`, React Router 8.5, Zustand 5.1, idb 8.0.
- Impeccable y calidad: tokens claros y oscuros en `DESIGN.md`; `impeccable detect` en verde (`[]`); 14 suites / 39 tests en verde (`npm test`), `npm run lint` y `npm run build` en verde.

## Decisiones clave (no repetir debates)
- Capa de datos aislada en `src/lib/data/` (protegida por ESLint `no-restricted-imports`). `usePasswordAuth` y `useGoogleAuth` encapsulan la autenticación.
- Dual Auth: Google OAuth + Email/Password autónomo sin depender de servicios externos de correo (permite a admins y clientes entrar de inmediato sin SMS o teléfonos dañados).
- Sesiones: el cliente almacena tokens Convex en `localStorage` mediante `useAuthActions().setSession(...)`.
- Panel admin: `/admin` protegido en backend (`role === "admin"`). Cualquier usuario creado por email/password o Google puede promoverse a admin en la tabla `users` del dashboard Convex.

## Próximos pasos
1. Crear PR y mergear rama `feat/password-auth` a `main`.
2. Crear la cuenta de usuario/admin con correo y contraseña en `http://localhost:5173/perfil` o `/admin`.
3. Promover dicha cuenta a `role: "admin"` en el dashboard de Convex (tabla `users`).

## ⚠️ NECESITA HUMANO
- [ ] Mergear rama `feat/password-auth` hacia `main`.
- [ ] En navegador: ir a `http://localhost:5173/admin` o `/perfil`, seleccionar "Crear cuenta", ingresar nombre, correo y contraseña.
- [ ] En dashboard Convex (`aware-setter-363` > Data > tabla `users`): cambiar el campo `role` de tu usuario de `"client"` a `"admin"`.
- [ ] Probar acceso directo al panel `/admin` con esas credenciales.
