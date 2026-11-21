# Identidad visual — Logo de empresa (ComerciArte SolarKit)

Archivos presentes en este directorio:
- `public/brand/Recurso 26.svg`: archivo original entregado por el propietario (`viewBox="0 0 858.05 170.72"`, isotipo circular `#a7ad2a` + logotipo `COMERCIARTE`).
- `public/brand/logo.svg`: copia canónica sin espacios en el nombre, precacheada por el Service Worker (`vite-plugin-pwa`) y referenciada en metadatos.

En el frontend (`src/components/ui/BrandLogo.tsx`), las curvas vectoriales oficiales del logo se renderizan adaptando los trazos oscuros (`#333333`) al token semántico `--color-ink` para garantizar contraste WCAG AAA tanto en modo claro como en modo oscuro, conservando el verde institucional `--color-brand-accent` (`#a7ad2a`).
