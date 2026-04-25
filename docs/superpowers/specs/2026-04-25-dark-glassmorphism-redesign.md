# FinanceOS — Dark Glassmorphism Redesign

**Date:** 2026-04-25
**Reference:** bridgemind.ai aesthetic
**Scope:** Full aesthetic overhaul across all pages (dashboard, transactions, investments, insurance, settings, auth)

## Design Decisions

- Full glassmorphism + grid background + radial glow
- Orange accent (#DA5427) matching bridgemind.ai exactly
- Dark-only theme (#0f0f0f background) — no light mode variant
- Plus Jakarta Sans + JetBrains Mono typography

## 1. Color System

| Token | Value | Usage |
|---|---|---|
| Background | `#0f0f0f` | Page background |
| Card BG | `rgba(255,255,255,0.03)` | All card surfaces |
| Card Border | `rgba(255,255,255,0.08)` | Card borders |
| Card Border Hover | `rgba(255,255,255,0.14)` | Card hover state |
| Card BG Hover | `rgba(255,255,255,0.06)` | Card hover background |
| Accent | `#DA5427` | Primary actions, highlights, active nav, chart primary |
| Positive | `#4ADE80` | Gains, deposits, success states |
| Negative | `#ef4444` | Losses, withdrawals, errors |
| Text Primary | `rgba(255,255,255,0.9)` | Headings, active text |
| Text Secondary | `rgba(255,255,255,0.6)` | Body text |
| Text Muted | `rgba(255,255,255,0.35)` | Labels, metadata |
| Divider | `rgba(255,255,255,0.04)` | Row separators |
| Border Subtle | `rgba(255,255,255,0.06)` | Section dividers |

### CSS Variable Mapping

Replace current CSS variables in `globals.css`:

```css
:root {
  --background: #0f0f0f;
  --foreground: rgba(255, 255, 255, 0.9);
  --card: rgba(255, 255, 255, 0.03);
  --card-foreground: rgba(255, 255, 255, 0.9);
  --card-border: rgba(255, 255, 255, 0.08);
  --card-border-hover: rgba(255, 255, 255, 0.14);
  --muted: rgba(255, 255, 255, 0.35);
  --muted-foreground: rgba(255, 255, 255, 0.6);
  --accent: #DA5427;
  --accent-foreground: #ffffff;
  --positive: #4ADE80;
  --negative: #ef4444;
  --border: rgba(255, 255, 255, 0.06);
  --ring: rgba(255, 255, 255, 0.2);
  --input: rgba(255, 255, 255, 0.03);
  --input-border: rgba(255, 255, 255, 0.08);
}
```

Remove all light mode variables — the app is dark-only. Remove `next-themes` ThemeProvider from layout, uninstall `next-themes` package, and remove `darkMode: 'class'` from Tailwind config.

## 2. Typography

### Fonts

- **Plus Jakarta Sans** (via `next/font/google`): all UI text — headings, body, labels, nav
- **JetBrains Mono** (via `next/font/google`): metric values, transaction amounts, financial numbers

### Type Scale

| Element | Size | Weight | Tracking | Opacity |
|---|---|---|---|---|
| Page title | 24-32px | 800 | -0.03em | 0.9 |
| Metric value | 28px | 800 | -0.03em | 1.0 |
| Section heading | 15px | 600 | 0 | 0.9 |
| Body text | 13-14px | 400 | 0 | 0.6 |
| Label | 10-11px | 400 | 0.18-0.22em, uppercase | 0.35 |
| Small/meta | 11px | 400 | 0 | 0.35 |

### Font Setup

In `apps/web/src/app/layout.tsx`:
```tsx
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700', '800'],
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['300', '400', '500'],
})
```

Update `tailwind.config.ts` fontFamily:
```ts
fontFamily: {
  sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
  mono: ['var(--font-mono)', 'monospace'],
}
```

## 3. Visual Effects

### Grid Background Overlay

Fixed, full-screen grid pattern behind all content:

```css
.bg-grid-overlay {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image:
    linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
  background-size: 4rem 4rem;
}
```

### Radial Accent Glow

Fixed, positioned top-right, subtle orange radial:

```css
.bg-radial-glow {
  position: fixed;
  top: -100px;
  right: -100px;
  width: 500px;
  height: 500px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(218,84,39,0.15), transparent 70%);
  pointer-events: none;
  z-index: 0;
}
```

Both overlays live in the dashboard layout, behind main content (`z-index: 0`), with content at `z-index: 1`.

### Glassmorphism Cards

Standard card class (used everywhere):
```
rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl
hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300
```

### No Drop Shadows

All depth is achieved through opacity, blur, and border brightness — never box-shadow.

## 4. Components

### Navigation (Top Bar)

- Left: orange rounded-square logo mark + "FinanceOS" bold text
- Center: nav links — active at `white/0.9`, inactive at `white/0.4`, hover to `white/0.7`
- Right: user avatar circle (`white/0.08` bg, `white/0.1` border)
- Mobile: bottom bar with icons, same dark glass style
- Bottom border: `border-t border-white/[0.06]`

### Buttons

| Variant | Style |
|---|---|
| Primary | `bg-white text-black rounded-none font-semibold hover:bg-white/90` |
| Secondary | `bg-transparent border border-white/[0.08] text-white hover:border-white/[0.2]` |
| Accent | `bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42]` |
| Ghost | `text-white/45 hover:text-white/90 hover:bg-white/[0.04]` |

### Inputs

```
bg-white/[0.03] border border-white/[0.08] rounded-none
text-white placeholder:text-white/[0.3]
focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2]
```

### Tables

- No alternating row colors
- Row dividers: `border-t border-white/[0.04]`
- Headers in label style: `10px, uppercase, tracking-[0.18em], text-white/[0.35]`
- Row hover: `bg-white/[0.02]`
- Amounts in JetBrains Mono

### Charts (Recharts)

- Primary color: `#DA5427` with gradient fill (solid to transparent)
- Grid lines: `rgba(255,255,255,0.04)`
- Axis labels: `white/0.35`, 10px
- Positive trend line: `#4ADE80`
- Negative trend line: `#ef4444`

## 5. Layout

- Max width: `max-w-7xl` (1280px), centered
- Card gap: `16px` (gap-4)
- Metric cards: 4-column grid (`grid-cols-4`), responsive to `grid-cols-2` on mobile
- Dashboard main: 2:1 split (`grid-cols-3` with chart spanning 2 cols)
- Section spacing: `24px` (mb-6) between major sections
- Card padding: `20px` (p-5)

## 6. Pages Affected

All pages get the new treatment:

1. **Auth (login/signup)** — dark glass card centered on grid background
2. **Dashboard** — metric cards, chart, transactions, AI input bar
3. **Transactions** — table with new styling, filters as glass chips
4. **Investments** — holdings table, ticker detail page
5. **Insurance** — policy cards in glass style
6. **Settings** — form inputs in dark glass style

## 7. Tailwind Config Changes

- Remove `darkMode: 'class'`
- Remove `brand` color scale (teal)
- Add custom colors for the new palette
- Update fontFamily to use CSS variables
- Add custom utility classes for grid overlay and glass card

## 8. Files to Modify

### Core styling
- `apps/web/src/app/globals.css` — new CSS variables, remove light mode, add grid/glow utilities
- `apps/web/tailwind.config.ts` — new colors, fonts, remove dark mode
- `apps/web/src/app/layout.tsx` — add fonts, remove ThemeProvider, uninstall next-themes
- `apps/web/src/app/auth/layout.tsx` (if exists) — dark glass background for auth pages

### Layouts & shared
- `apps/web/src/app/(dashboard)/layout.tsx` — add grid overlay, radial glow, new nav styling
- `apps/web/src/components/shared/Nav.tsx` — full restyle to dark top bar

### Page components
- `apps/web/src/app/(dashboard)/page.tsx` — dashboard with new card/charts
- `apps/web/src/app/(dashboard)/transactions/page.tsx`
- `apps/web/src/app/(dashboard)/investments/page.tsx`
- `apps/web/src/app/(dashboard)/investments/[ticker]/page.tsx`
- `apps/web/src/app/(dashboard)/insurance/page.tsx`
- `apps/web/src/app/(dashboard)/settings/page.tsx`
- `apps/web/src/app/auth/login/page.tsx`
- `apps/web/src/app/auth/signup/page.tsx`

### Custom components
- `apps/web/src/components/dashboard/MetricCard.tsx`
- `apps/web/src/components/dashboard/NetWorthChart.tsx`
- `apps/web/src/components/dashboard/TransactionList.tsx`
- `apps/web/src/components/dashboard/SmartInputBar.tsx`
- `apps/web/src/components/dashboard/InsightsPanel.tsx`
- All investment, insurance, and settings components
