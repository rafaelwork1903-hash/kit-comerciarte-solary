---
name: "ComerciArte SolarKit"
description: "Offline-first photovoltaic equipment catalog, solar kit builder, and real-time store administration PWA."
colors:
  action: "#2563eb"
  action-hover: "#1d4ed8"
  brand-plate: "transparent"
  confirm: "#15803d"
  confirm-hover: "#166534"
  danger: "#dc2626"
  danger-hover: "#b91c1c"
  canvas: "#f3f4f6"
  surface: "#ffffff"
  surface-muted: "#f9fafb"
  surface-subtle: "#eff6ff"
  border: "#e5e7eb"
  border-strong: "#d1d5db"
  ink: "#111827"
  ink-muted: "#4b5563"
  ink-subtle: "#6b7280"
  success-bg: "#dcfce7"
  success-fg: "#166534"
  warning-bg: "#fef3c7"
  warning-fg: "#78350f"
  error-bg: "#fee2e2"
  error-fg: "#991b1b"
  info-bg: "#dbeafe"
  info-fg: "#1e40af"
typography:
  headline:
    fontFamily: "\"Public Sans Variable\", \"Public Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.333
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Public Sans Variable\", \"Public Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0em"
  body:
    fontFamily: "\"Public Sans Variable\", \"Public Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.429
    letterSpacing: "0em"
  label:
    fontFamily: "\"Public Sans Variable\", \"Public Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.333
    letterSpacing: "0em"
rounded:
  control: "8px"
  card: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
  button-confirm:
    backgroundColor: "{colors.confirm}"
    textColor: "{colors.surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-confirm-hover:
    backgroundColor: "{colors.confirm-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-danger-hover:
    backgroundColor: "{colors.danger-hover}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "44px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  chip-active:
    backgroundColor: "{colors.action}"
    textColor: "{colors.surface}"
  badge:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  header-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: "56px"
    padding: "0 16px"
  kit-dock:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
---

# Design System: ComerciArte SolarKit

## Overview

**Creative North Star: "La Ficha Solar Clara"**

ComerciArte SolarKit is an Operate-mode retail catalog and photovoltaic kit configurator designed for daylight legibility inside a physical hardware showroom. Every screen translates technical solar specifications—wattage, stock availability, unit price, and installation assembly costs—into crisp, pure-white product sheets set over a cool neutral daylight mist canvas, built for fast one-handed mobile selection in store aisles and calm, tabular order supervision on desktop or tablet.

Following the confirmed "Estándar E-commerce Solar" direction (benchmarking Mercado Libre / Amazon catalog clarity, Leroy Merlin / Home Depot hardware spec legibility, and Shopify POS / Tienda Nube rapid local checkout), the interface stays relentlessly utilitarian and scannable. Interactive hierarchy relies on clean 1px hairlines, disciplined cobalt selection cues, WCAG AA emerald confirmation triggers, and aligned tabular numerals rather than dark-mode chrome, decorative gradients, glassmorphism, or hover-only metadata.

**Key Characteristics:**
- Daylight showroom contrast pairing pure-white (`#ffffff`) specification cards with a cool neutral mist (`#f3f4f6`) canvas and crisp `1px` hairlines (`#e5e7eb`).
- Clear two-accent action grammar separating retail cobalt (`#2563eb`) selection/navigation controls from WCAG AA emerald (`#15803d`) order confirmation and live sync indicators.
- Single neo-grotesque type family (`Public Sans Variable`) with mandatory `tabular-nums` alignment across wattage, prices, stock counts, and kit totals.
- Mobile-first `44px` primary touch targets anchored by a persistent bottom kit dock (`KitMobileDock`) on narrow viewports that expands into a sticky `360px` right inspector rail on desktop (`1024px+`).
- High-contrast semantic status chips exclusively scoping amber (`#78350f` on `#fef3c7`) to offline-queued, low-stock, or pending-order states and crimson (`#991b1b` on `#fee2e2`) to out-of-stock, validation, and destructive actions.

## Colors

A cool neutral daylight mist canvas anchored by crisp pure-white cards, retail cobalt primary controls, WCAG AA emerald confirmation cues, and strictly scoped semantic status pairs.

### Primary
- **Retail Cobalt (`action`, `#2563eb`)**: Primary interactive color for adding products to a kit, active category filter pills, active navigation states, focus outlines, and step progress bars.
- **Deep Cobalt (`action-hover`, `#1d4ed8`)**: Hover and active-press feedback state on primary cobalt buttons and links.
- **Ice Cobalt Tint (`surface-subtle`, `#eff6ff`)**: Soft active background wash for selected navigation items and active in-kit quantity stepper controls.
- **ComerciArte Brand Plate (`brand-plate`, `transparent` light / `#f8fafc` dark)**: Semantic backing container behind `<img src="/brand/logo.svg" />` in `BrandLogo` (`variant="full"`), staying invisible on pure-white light surfaces and lifting dark `#333` brand letterforms to WCAG AAA contrast in dark mode while preserving the official olive `#a7ad2a` accents from the SVG asset.

### Secondary
- **Confirmation Emerald (`confirm`, `#15803d`)**: WCAG AA high-contrast green reserved strictly for order confirmation buttons (`Confirmar pedido`, `Ver kit` when populated) and final profile-wizard submission.
- **Deep Emerald (`confirm-hover`, `#166534`)**: Hover state for confirmation CTA buttons.

### Tertiary
- **Danger Crimson (`danger`, `#dc2626`)**: High-emphasis solid fill reserved for confirmed destructive operations (such as deleting inventory items or photos).
- **Deep Crimson (`danger-hover`, `#b91c1c`)**: Hover state for solid danger buttons.
- **Success Pair (`success-bg` `#dcfce7` / `success-fg` `#166534`)**: In-stock product counts (`> 5`), live online connection badge (`En línea` / `Red OK`), online order receipt banners, and saved settings confirmations.
- **Warning Pair (`warning-bg` `#fef3c7` / `warning-fg` `#78350f`)**: Offline status pills (`Sin conexión`), queued offline order badges, pending admin order counters, incomplete profile alerts, and low-stock badges (`<= 5`).
- **Error Pair (`error-bg` `#fee2e2` / `error-fg` `#991b1b`)**: Out-of-stock (`Agotado`) badges, form validation errors, network/mutation failure alerts, restricted access icon well, and `dangerOutline` button text.
- **Info Pair (`info-bg` `#dbeafe` / `info-fg` `#1e40af`)**: Wattage specification chips (`W` / `kW`), installation/kit empty-state icon wells, and text selection highlight background.

### Neutral
- **Daylight Mist (`canvas`, `#f3f4f6`)**: Root page background and neutral badge fill, eliminating glare while separating white cards without heavy shadows.
- **Pure White (`surface`, `#ffffff`)**: Card surfaces, sticky `TopHeader`, `KitMobileDock`, form inputs, secondary buttons, and unselected filter pills.
- **Frost Gray (`surface-muted`, `#f9fafb`)**: Hover fill for secondary/ghost buttons, thumbnail image wells, disabled field fills, and read-only calculation previews.
- **Hairline Gray (`border`, `#e5e7eb`)**: Standard `1px` structural divider for cards, header/dock edges, list item separators, and neutral badges.
- **Control Border (`border-strong`, `#d1d5db`)**: Higher-definition `1px` border on form inputs, secondary buttons, unselected chips, quantity steppers, and hovered cards.
- **Slate Ink (`ink`, `#111827`)**: Primary body copy, product names, prices, totals, headings, and high-contrast labels.
- **Muted Slate (`ink-muted`, `#4b5563`)**: Subtitles, brand/type metadata, specification copy, secondary nav labels, and definition list keys.
- **Subtle Slate (`ink-subtle`, `#6b7280`)**: Input placeholders, search/empty-state icons, category fallback icons, and disabled input text.

### Named Rules
**The Action vs. Confirmation Split Rule.** Cobalt (`#2563eb` light / `#3b82f6` dark) governs browsing, filtering, form focus, and building the solar kit; emerald (`#15803d` light / `#16a34a` dark) is reserved exclusively for final order confirmation triggers and online status so customers never confuse kit editing with order submission.

**The Scoped Status Hue Rule.** Amber (`#fef3c7` / `#78350f` light, `#451a03` / `#fde68a` dark) appears only for offline-queued states, low stock, or pending attention, and crimson (`#fee2e2` / `#991b1b` light, `#450a0a` / `#fca5a5` dark) appears only for errors, exhausted stock, or destructive actions—never for decorative tags or marketing emphasis.

**The Paired Contrast Rule.** Every tinted status badge or feedback banner must pair its semantic background token directly with its matching foreground token (`success-bg`/`success-fg`, `warning-bg`/`warning-fg`, `error-bg`/`error-fg`, `info-bg`/`info-fg`) to preserve legible contrast under all showroom and night lighting conditions.

**The Dual-Mode Background & Contrast Parity Rule.** Both daylight (`light`) and showroom night (`dark`) modes operate through the same semantic tokens. On dark mode, `--color-canvas` shifts to deep charcoal slate (`#0b0f19`) and `--color-surface` to elevated navy-slate (`#131b2e`), while typography shifts to luminous slate ink (`#f8fafc` primary, `#94a3b8` muted) guaranteeing >=6.5:1 WCAG AA contrast, and semantic status pairs maintain >=7.4:1 WCAG AAA contrast. Switching is persistent in `localStorage`, non-flashing on load, and respects `prefers-color-scheme`.

### Dark Mode Palette Reference (Tailored Tokens)
- **Canvas (`--color-canvas`, `#0b0f19`)**: Deep neutral charcoal slate, eliminating glare in dim warehouse and evening consultation settings.
- **Surface (`--color-surface`, `#131b2e`)**: Elevated card and header surface with crisp separation over the canvas.
- **Surface Muted (`--color-surface-muted`, `#1e293b`)**: Hover background for secondary controls and thumbnail wells.
- **Surface Subtle (`--color-surface-subtle`, `#172554`)**: Soft dark-cobalt tint for active route indicators and quantity stepper backgrounds.
- **Border (`--color-border`, `#1e293b`)**: 1px subtle hairline card divider.
- **Border Strong (`--color-border-strong`, `#334155`)**: Higher-definition border for form inputs, chips, and stepper controls.
- **Ink (`--color-ink`, `#f8fafc`)**: Luminous slate off-white, yielding 15.4:1 contrast against surface.
- **Ink Muted (`--color-ink-muted`, `#94a3b8`)**: Legible metadata, yielding 6.5:1 contrast against surface.
- **Ink Subtle (`--color-ink-subtle`, `#64748b`)**: Non-text hints and placeholders (3.5:1 contrast).
- **Action (`--color-action`, `#3b82f6` / hover `#60a5fa`)**: Luminous retail cobalt tuned for dark surface visibility.
- **Brand Plate (`--color-brand-plate`, `#f8fafc`)**: Crisp off-white pill plate behind `/brand/logo.svg` in dark mode so `#333` brand letterforms keep >=12:1 contrast.
- **Confirm (`--color-confirm`, `#16a34a` / hover `#22c55e`)**: High-contrast emerald confirmation action button.
- **Dark Status Pairs**: Success (`#064e3b` / `#6ee7b7`), Warning (`#451a03` / `#fde68a`), Error (`#450a0a` / `#fca5a5`), Info (`#1e3a8a` / `#93c5fd`).

## Typography

**Display Font:** Public Sans Variable (fallback: Public Sans, system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Public Sans Variable (fallback: Public Sans, system-ui, -apple-system, Segoe UI, sans-serif)
**Numeric Treatment:** Tabular lining numerals (`font-variant-numeric: tabular-nums`)

**Character:** A single self-hosted neo-grotesque variable typeface (`@fontsource-variable/public-sans`) tuned for unambiguous retail scanning, relying on crisp semibold/bold weight contrasts and vertically aligned tabular figures rather than multi-font pairings or ornamental serifs. ComerciArte SolarKit operates without a marketing hero display tier; the hierarchy begins cleanly at compact `24px` page headlines.

### Hierarchy
- **Headline** (`700`, `1.5rem` / `24px`, `1.333` line-height, `-0.025em` tracking): Primary route headings (`Catálogo fotovoltaico`, `Mis pedidos`, `Administración de tienda`); standalone auth gates, profile cards, and 404 titles step cleanly to `1.25rem` (`20px`).
- **Title** (`700`, `1rem` / `16px`, `1.5` line-height, `0em` tracking): Equipment titles in `ProductCard`, empty-state headings, and form section headers; panel headers (`Tu Kit Solar`), unit prices, and summary totals emphasize at `1.125rem` (`18px`)–`1.25rem` (`20px`).
- **Body** (`400`–`600`, `0.875rem` / `14px`, `1.429` line-height, `0em` tracking): Page subtitles, readable descriptions (`max-w-md` centered on empty states, relaxed leading on technical specs), form fields, order line items, and standard `sm`/`md` button labels (`1rem` / `16px` on `lg` checkout CTAs).
- **Label** (`600`, `0.75rem` / `12px`, `1.333`–`1.667` line-height, `0em` tracking): Category filter chips, status badges, brand/category sublines, helper hints, and inline validation alerts.

### Named Rules
**The Tabular Spec Rule.** Every wattage figure, currency amount, stock count, stepper quantity, phone number, CI, and progress fraction must carry `.tabular-nums` (`font-variant-numeric: tabular-nums`) so stacked catalog rows and checkout totals align digit-for-digit.

**The Single-Family Hierarchy Rule.** Visual rank is expressed strictly through the `12px`–`24px` scale, `600`–`700` weight shifts, and Slate Ink contrast (`#111827` vs. `#4b5563` / `#6b7280`)—never by introducing secondary display fonts or all-caps eyebrow kickers.

## Layout

ComerciArte SolarKit organizes around a sticky `56px` (`h-14`) full-width `TopHeader` (`max-w-6xl` / `1152px` inner container, `10px`–`16px` horizontal padding) above a single-column mobile / dual-track desktop workspace:

- **Catalog & Sticky Filter Bar:** The main catalog sits inside `max-w-6xl` (`1152px`) with `16px` horizontal gutters, `24px`–`28px` top spacing, and `112px` (`pb-28`) bottom padding on mobile to clear the fixed bottom dock (`40px` at `lg+`). Directly below the `56px` header sits a sticky toolbar (`top: 56px`, `z-30`) on `--color-canvas` containing a `max-w-md` (`448px`) search field and horizontally scrollable category filter pills with a `40px` right-edge canvas fade gradient below `640px`.
- **Responsive Catalog + Inspector Grid:** Below `1024px` (`lg`), products stack in `1` column (or `2` columns from `640px` / `sm` upward with `14px` grid gaps) while `KitMobileDock` stays pinned to the bottom edge. At `1024px+` (`lg`), the layout splits into `grid-cols-[minmax(0,1fr)_360px]` with a `24px` (`gap-6`) gutter, pinning `KitSummaryPanel` as a sticky `360px` right-hand inspector rail (`top: 192px`).
- **Secondary Surfaces:** Admin (`/admin`) uses `max-w-5xl` (`1024px`), invoice & order detail (`/pedidos/:orderId`, `OrderDetailPage.tsx`) uses `max-w-4xl` (`896px`) with a single hairline-divided `.invoice-sheet` card and `@media print` daylight paper overrides (`.no-print` hides navigation/action chrome and forces `#ffffff` paper / `#111827` ink even from dark mode), customer order history (`/pedidos`) uses `max-w-3xl` (`768px`), profile management (`/perfil`) uses `max-w-2xl` (`672px`), and auth gates or 404 states center within `max-w-md` (`448px`).
- **Spacing Rhythm:** Built on a `4px` base unit (`4px` tight inline/icon gaps, `8px` control & chip gaps, `12px`–`16px` card inner gaps & page gutters, `24px` section & desktop column rhythm, `32px` empty-state card padding).

### Named Rules
**The One-Handed Store Aisle Rule.** All primary mobile interactions—buttons (`md` `44px`, `lg` `48px`), text inputs (`44px`), quantity stepper halves (`44px × 44px`), and mobile filter pills (`44px`)—maintain at least a `44px` hit target while keeping the kit dock anchored in the bottom thumb zone below `1024px`.

## Elevation & Depth

ComerciArte SolarKit uses a restrained hairline-and-luminance hybrid model rather than dramatic drop shadows. Pure-white (`#ffffff`) cards lift cleanly off the cool neutral `#f3f4f6` canvas through surface contrast and `1px` `#e5e7eb` borders (`#d1d5db` on interactive controls and card hover), reserving soft shadows only for resting container grounding and the fixed mobile bottom dock.

### Shadow Vocabulary
- **Card Surface (`--shadow-card`)** (`box-shadow: 0 1px 2px rgb(17 24 39 / 0.05), 0 1px 3px rgb(17 24 39 / 0.04)`): Whisper-quiet resting separation used on `ProductCard`, `KitSummaryPanel`, order history cards, admin panels, and empty-state boxes.
- **Bottom Dock & Sheet (`--shadow-dock`)** (`box-shadow: 0 -4px 16px rgb(17 24 39 / 0.08)`): Upward-projected ambient shadow reserved for the fixed mobile `KitMobileDock` summary bar and its expanded `90dvh` checkout bottom drawer over a `50%` ink backdrop (`rgb(17 24 39 / 0.5)`).

### Named Rules
**The Hairline-First Depth Rule.** Structural containment comes first from `1px` borders (`#e5e7eb` / `#d1d5db`) and canvas-to-surface contrast; hover states shift border tone or subtle background wash rather than escalating shadow blur or lifting elements off the page.

## Shapes

Three exact corner tokens establish clear tactile grouping across every screen:

- **Control Radius (`--radius-control`, `8px`)**: Applied consistently to buttons, inputs, selects, textareas, paired `- / qty / +` steppers, product thumbnail boxes, header navigation links, admin section tabs, and inline alert banners.
- **Card Radius (`--radius-card`, `12px`)**: Applied to product cards, kit summary rails, order cards, form panels, skeleton placeholders, and empty-state containers.
- **Pill Radius (`--radius-pill`, `9999px`)**: Applied to horizontal category filter chips, status filter pills, `Badge` tags, `ConnectionStatusPill`, wizard progress bars, avatar circles, and gallery pagination dots.

Nested thumbnails (`8px` radius) inside product cards (`12px` radius with `14px`–`16px` padding) preserve concentric optical framing without hard `0px` corners or oversized pillow rounding.

## Components

Every UI primitive is self-contained, token-driven, and uses `150ms` color transitions collapsed to `0.01ms` under `prefers-reduced-motion`.

### Buttons
Crisp, rectangular-softened controls (`8px` radius, `600` weight) sized for store-floor thumb precision (`sm` `44px` mobile / `40px` `sm+`, `md` `44px`, `lg` `48px` with `16px` text).
- **Shape:** Control radius (`8px`), `font-semibold`, `150ms` color transition (`transition-colors duration-150`).
- **Primary (`action`):** `#2563eb` background, `#ffffff` text, transparent `1px` border, `10px 16px` (`md`) padding; transitions to `#1d4ed8` on hover.
- **Confirm (`confirm`):** `#15803d` background, `#ffffff` text, transitions to `#166534` on hover; paired with `lg` (`12px 20px`, `48px` height) on full-width checkout confirmation or `md` inside `KitMobileDock`.
- **Secondary / Ghost / Danger:** `secondary` pairs `#ffffff` background with `#111827` text and `1px` `#d1d5db` border (`#f9fafb` hover); `ghost` uses transparent fill and `#4b5563` text (`#f9fafb` hover, `#111827` ink); `danger` uses `#dc2626` solid (`#b91c1c` hover) and `dangerOutline` pairs `#ffffff` with `#991b1b` text and `30%` `#991b1b` border (`#fee2e2` hover).
- **Focus & Disabled:** Global `2px solid #2563eb` `:focus-visible` outline (`2px` offset); `50%` opacity with `not-allowed` cursor when disabled or `isLoading`.

### Chips
Compact pill toggles for filtering equipment categories in `CatalogPage` and order status in `AdminOrdersTab`.
- **Style:** Pill radius (`9999px`), `12px` semibold label, `8px 16px` padding, `44px` min-height on mobile (`40px` at `sm+`), `1px` border.
- **State:** Unselected uses `#ffffff` fill, `#4b5563` ink, and `#d1d5db` border (`#f9fafb` hover, `#111827` text); active selected state switches to `#2563eb` fill, `#ffffff` text, and `#2563eb` border.

### Badges & Connection Pill
Inline `20px`-line-height pills (`Badge.tsx`, `ConnectionStatusPill.tsx`) with `9999px` radius, `2px 10px` padding, `12px` semibold text, and optional `12px`–`14px` stroked Lucide icon (`1.75`–`2.2` stroke width).
- **Style:** Five paired semantic tones (`success`, `warning`, `error`, `info`, and bordered `neutral` on `#f3f4f6`).
- **State:** `ConnectionStatusPill` in compact header mode shows an icon-only semantic pill below `420px` (with screen-reader labels preserved), `Red OK` / `Offline` between `420px` and `639px`, and `En línea` / `Sin conexión` from `640px` upward, appending an amber queued-orders counter pill on `sm+` (avoiding duplicate mobile badges alongside the `Pedidos` nav counter).

### Cards / Containers
Structured specification containers across catalog, orders, and admin management.
- **Corner Style:** Card radius (`12px`).
- **Background:** Pure white (`#ffffff`) over `#f3f4f6` canvas.
- **Shadow Strategy:** Resting `--shadow-card` elevation (`Elevation & Depth`).
- **Border:** `1px` `#e5e7eb` hairline (`#d1d5db` on interactive hover in `ProductCard` and active `AdminProductForm` panels).
- **Internal Padding:** `14px`–`16px` on product and order cards; `16px`–`20px` on inspector and admin configuration panels; `32px` on centered empty-state cards.

### Inputs / Fields
Accessible daylight form controls (`Input`, `Select`, `Textarea`, `FieldLabel`) built for fast touch entry in `CatalogPage`, `ProfileWizard`, and `AdminProductForm`.
- **Style:** `8px` radius, `1px` `#d1d5db` border, `#ffffff` fill, `10px 14px` padding (`44px` min-height; `96px` on textareas), `14px` `#111827` text, `#6b7280` placeholder.
- **Focus:** Shifts border to `#2563eb` with an inline `2px solid #2563eb` `:focus-visible` outline (`0px` offset).
- **Error / Disabled:** Inline `role="alert"` validation message in `12px` `#991b1b` below the field; disabled state applies `#f9fafb` fill and `#6b7280` text.

### Navigation
Sticky header bar (`TopHeader.tsx`) and horizontal admin section switchers (`AdminPage.tsx`).
- **Global Top Bar:** `56px` sticky `#ffffff` bar (`1px` `#e5e7eb` bottom border) housing the real `/icons/icon.svg` circular ComerciArte emblem (`28px` mobile / `32px` `sm+`) + `ComerciArte SolarKit` bold title (`BrandLogo.tsx`, while `AuthSection.tsx` displays the full `/brand/logo.svg` lockup over `--color-brand-plate`), inline `ConnectionStatusPill`, and `44px × 44px` `8px`-radius links (`Pedidos`, conditional `Admin`, `Cuenta` — icon-only with explicit `aria-label` below `sm:`, revealing text labels at `sm+`). Active routes receive `#eff6ff` fill, `1px` `#2563eb` border, and `#2563eb` ink.
- **Admin Tabs:** Horizontally scrollable `44px`-tall `8px`-radius section buttons (`Bandeja de pedidos`, `Inventario`, `Accesorios de kits`) alternating `#2563eb` solid active fill with `#ffffff` bordered inactive pills.

### Signature Component: Kit Summary Inspector & Mobile Dock
Dual-viewport shopping dock (`KitSummaryPanel.tsx`, `KitMobileDock.tsx`, `ProductCard.tsx` stepper) engineered for real-time wattage and cost accumulation offline or online.
- **Product Stepper & Spec Drawer:** Adding an item swaps the card's `Agregar` button into an inline `44px`-tall bordered cobalt stepper (`- / qty / +`) tinted with `#eff6ff`, paired with an expandable `Ver especificaciones` disclosure row and `8px`-radius `ProductThumbnail` (`40px` fallback icon box, `80px`–`96px` photo box).
- **Desktop Rail & Mobile Dock:** Desktop (`lg+`) renders a sticky `360px` card displaying item lines, `44px` delete/quantity controls, automatic wholesale kit savings banner (`success-bg`/`success-fg`, net USD + `%`), kit-only sequential extras (`Incluir accesorios y componentes del kit` matched by inverter wattage & panel count -> unlocks `Montaje e instalación (7%)` -> unlocks `Garantía extendida (5%)`) with live preview costs, tabular breakdown (`Subtotal precios minoristas` / `Subtotal equipos`, `Ahorro Kit Solar`, `Montaje técnico (7%)`, `Garantía extendida (5%)`, `Total estimado`), and embedded `CheckoutSection`. Below `1024px`, `KitMobileDock` anchors at `bottom: 0` with `--shadow-dock`, summarizing count, active `Kit solar` / `+Accesorios` / `+Montaje` / `+Garantía` indicators, total `$`, inline savings when applicable, and a green `Ver kit (N)` trigger opening a `90dvh` sheet.

## Do's and Don'ts

### Do:
- **Do** use CSS custom property tokens (`--color-canvas`, `--color-surface`, `--color-action`, `--color-confirm`, `--radius-card`, `--radius-control`) across all components rather than raw color values.
- **Do** apply `tabular-nums` to every wattage, currency price, stock count, stepper quantity, CI, phone number, and pending-order counter.
- **Do** pair semantic badges and banners strictly with their matching high-contrast background and foreground tokens (`#166534` on `#dcfce7`, `#78350f` on `#fef3c7`, `#991b1b` on `#fee2e2`, `#1e40af` on `#dbeafe` in light mode; `#6ee7b7` on `#064e3b`, `#fde68a` on `#451a03`, `#fca5a5` on `#450a0a`, `#93c5fd` on `#1e3a8a` in dark mode).
- **Do** keep primary interactive hit areas (buttons, inputs, category filter chips, stepper controls, theme toggle) at `44px` (`min-h-11`) on mobile for dependable one-handed showroom use.
- **Do** reserve emerald (`#15803d` / `#16a34a`) strictly for order confirmation CTAs and live sync indicators, leaving cobalt (`#2563eb` / `#3b82f6`) for browsing, filtering, and kit assembly.

### Don't:
- **Don't** use raw uncalibrated colors or hardcoded hex codes over components that break under theme switching or compromise legibility.
- **Don't** replace semantic tokens with default Tailwind palette classes (`bg-blue-600`, `text-gray-500`) or invent unrecorded radii outside `8px` (`--radius-control`), `12px` (`--radius-card`), and `9999px` (`--radius-pill`).
- **Don't** hide essential wattage, stock status, or price data behind hover tooltips or collapsed overlays on touch devices.
- **Don't** apply amber or crimson styling to neutral navigation chrome or promotional highlights.
- **Don't** add secondary display typefaces, uppercase eyebrow kickers, or heavy multi-layer elevation shadows beyond `--shadow-card` and `--shadow-dock`.
