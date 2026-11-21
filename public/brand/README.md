# Identidad visual — Logo de empresa (ComerciArte SolarKit)

Activos vectoriales y raster oficiales de marca:
- `public/brand/logo.svg`: logotipo horizontal completo (`viewBox="0 0 858.05 170.72"`, isotipo circular `#a7ad2a` + logotipo `COMERCIARTE`). Se renderiza mediante `<img src="/brand/logo.svg" />` en `BrandLogo` (`variant="full"`, pantalla de acceso) con soporte de contraste claro/oscuro a través del token `--color-brand-plate`, y se precachea offline mediante `vite-plugin-pwa` (`includeAssets: ["brand/*.svg", ...]`).
- `public/icons/icon.svg`: isotipo circular 1:1 (`viewBox="0 0 170.75 170.72"`, `#a7ad2a`). Se utiliza en el encabezado compacto (`BrandLogo` `variant="header"`), en el favicon (`index.html`) y como icono vectorial del manifiesto PWA (`vite.config.ts`).
- `public/icons/icon-192.png` y `public/icons/icon-512.png`: exportaciones PNG (192×192 y 512×512 con margen seguro para iconos `maskable` y `apple-touch-icon`) rasterizadas desde `public/icons/icon.svg`.

## Reemplazo futuro del logo
- Sustituir `public/brand/logo.svg` (con `viewBox` ajustado y fondo transparente) actualiza automáticamente el logotipo completo sin modificar código React.
- Si cambia el isotipo cuadrado, actualizar `public/icons/icon.svg` y regenerar `public/icons/icon-192.png` e `public/icons/icon-512.png`.
