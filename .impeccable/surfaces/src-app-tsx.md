---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface Brief — SolarKit App Shell, Catálogo, Kit Builder & Admin

## Scope & Mode
- **Surface:** Customer Catalog & Kit Builder (`/`), Orders & Account Wizard (`/pedidos`, `/perfil`), Protected Admin Inventory & Orders (`/admin`).
- **Mode:** Operate (shoppers in physical store aisles on mobile; store owner managing real-time inventory/orders on desktop/tablet).

## Product Context & Constraints
- Spanish UI throughout; code/identifiers in English.
- Offline-first via IndexedDB (`idb`) catalog snapshot + order queue, paired with VitePWA Workbox caching.
- Data layer isolated in `@/lib/data` and `@/lib/convex` (no component imports `convex/`).
- Craft bar benchmarks (confirmed by user): Mercado Libre / Amazon, Leroy Merlin / Home Depot, Shopify POS / Tienda Nube.

## Direction contract
- THESIS: A crisp, daylight-ready photovoltaic retail catalog and kit configurator played straight at standard commerce fidelity (Mercado Libre clarity, Leroy Merlin spec legibility, Shopify POS fast dock), so shoppers under store lights compare wattage, stock, and cost without learning a custom interface.
- OWN-WORLD: Pure white surface cards (`#ffffff`) with 1px neutral hairlines (`#e5e7eb`) and restrained radius (`12px`) over a neutral light canvas (`#f3f4f6`); slate ink (`#111827`) and muted metadata (`#4b5563`); trusted commerce cobalt blue (`#2563eb`) for primary selection/filters/add controls, WCAG AA confirmation emerald green (`#15803d`, 5.02:1 with white text, adapted from `#16a34a` for accessibility) for checkout CTA and live sync, amber (`#78350f` on `#fef3c7`) exclusively for offline-queued / low-stock / pending order badges, crimson (`#dc2626`) exclusively for errors / out-of-stock / guarded deletes; clean self-hosted `'Public Sans', system-ui, sans-serif` with `tabular-nums` on every wattage, price, and stock number.
- STORY: The visitor scans the store QR on their phone, immediately sees active equipment cached offline with real wattage and stock, adds items into their live kit dock with optional installation mounting, authenticates once with Google + quick 3-step contact wizard (Nombre, Teléfono, CI), and submits—receiving instant order confirmation or safe IndexedDB offline queueing that auto-syncs on reconnect.
- FIRST VIEWPORT: Single 56px sticky top bar (`SolarKit`, inline compact connection status pill `En línea` / `Red OK` / `Sin conexión`, queued badge when active, customer orders button, Google sign-in / Admin link), sticky search + horizontal category filter chips (`Todos`, `Paneles`, `Inversores`, `Baterías`, `Controladores`, `Accesorios`) with right-edge scroll fade on mobile, responsive single-column mobile / two-column desktop white product cards with brand/type below heading, right-aligned price+stepper action zone, and anchored bottom Kit Summary bar (`lg:` persistent right inspector rail) showing accumulated `W`, active `Montaje` indicator, total `$`, and primary green `Ver kit` / `Confirmar pedido` action.
- FORM: Estándar E-commerce Solar (standing canon exit selected by user over assigned roll candidate 5), committed across client & admin views at full Mercado Libre / Leroy Merlin / Shopify POS craft bar, seed:975076ea545b77d3.
- FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
