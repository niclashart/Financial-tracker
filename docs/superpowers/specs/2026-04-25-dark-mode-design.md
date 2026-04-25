# Dark Mode Design — FinanceOS

**Date:** 2026-04-25
**Approach:** CSS variables + `next-themes` library (Approach A)

## Overview

Add dark mode to FinanceOS that follows the user's system preference by default and can be overridden via a toggle button in the nav bar. The user's choice is persisted in localStorage and synced across tabs.

## Infrastructure

- **Library:** `next-themes` (~1KB) — handles system preference detection (`prefers-color-scheme`), localStorage persistence, SSR flash prevention, and tab sync.
- **Tailwind config:** Add `darkMode: 'class'` to `tailwind.config.ts`.
- **Root layout:** Wrap `<html>` with `<ThemeProvider attribute="class" defaultTheme="system" enableSystem>`. The `suppressHydrationWarning` prop must be added to `<html>` to avoid React hydration mismatch from the injected class.

## CSS Variables

Define dark variants under a `.dark` selector in `globals.css`, reusing the same variable names so all `var(--*)` references work in both themes.

| Variable            | Light       | Dark            | Rationale                  |
|---------------------|-------------|-----------------|----------------------------|
| `--background`      | `#f8fafc`   | `#0f172a`       | slate-50 → slate-900       |
| `--foreground`      | `#0f172a`   | `#f1f5f9`       | slate-900 → slate-100      |
| `--card`            | `#ffffff`   | `#1e293b`       | white → slate-800          |
| `--card-border`     | `#e2e8f0`   | `#334155`       | slate-200 → slate-700      |
| `--muted`           | `#64748b`   | `#94a3b8`       | slate-500 → slate-400      |
| `--brand`           | `#14b8a6`   | `#2dd4bf`       | teal-500 → teal-400 (lighter for dark bg) |
| `--brand-light`     | `#f0fdfa`   | `#042f2e`       | teal-50 → teal-950         |
| `--warning`         | `#f59e0b`   | `#f59e0b`       | unchanged                  |
| `--warning-light`   | `#fffbeb`   | `#451a03`       | amber-50 → amber-950       |
| `--danger`          | `#ef4444`   | `#ef4444`       | unchanged                  |
| `--danger-light`    | `#fef2f2`   | `#450a0a`       | red-50 → red-950           |
| `--success`         | `#22c55e`   | `#22c55e`       | unchanged                  |
| `--success-light`   | `#f0fdf4`   | `#052e16`       | green-50 → green-950       |

## Toggle Component

- **Location:** `apps/web/src/components/shared/ThemeToggle.tsx` — client component.
- **Placement:** In the nav bar, between the user email and the avatar button.
- **Behavior:** Cycles through `system → light → dark` (or toggles dark/light). Uses `useTheme()` from `next-themes`.
- **Visual:** Inline SVG sun/moon icons (no icon library needed). Styled to match the existing nav aesthetic.

## Component Updates

All components with hardcoded Tailwind color classes need `dark:` variants or need to be converted to use CSS variables.

### Pattern for updates

- `bg-white` → `bg-[var(--card)]` (where appropriate) or `dark:bg-slate-800`
- `border-slate-200` → `border-[var(--card-border)]` or `dark:border-slate-700`
- `text-slate-900` → `text-[var(--foreground)]` or `dark:text-slate-100`
- `text-slate-500` / `text-slate-400` → `text-[var(--muted)]` or `dark:text-slate-400`

### Files to update

Key files with hardcoded light colors (not exhaustive — will be audited during implementation):

- `Nav.tsx` — header bg, borders, text colors, active/hover states, mobile bottom nav
- `Dashboard page` — card backgrounds, text colors
- `Transactions page` — table rows, headers, category badges
- `Investments page` — holdings table, summary cards
- `Insurance page` — policy cards, summary sections
- `SmartInputBar.tsx` — input field styling
- `TransactionForm.tsx` — form inputs, labels

## Non-goals

- Custom color themes beyond light/dark
- Per-page theme settings
- Animated theme transitions
