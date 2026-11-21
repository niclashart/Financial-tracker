# FinanceOS

Personal finance tracker: transactions, budgets, investments, subscriptions, goals, insurance and tax overview in one dashboard. Built as a Next.js web app on Supabase, with an optional Tauri desktop shell.

> The repository is named `Financial-tracker`; the product and package names use `FinanceOS` / `@financeos/*`.

## Features

The dashboard (`apps/web/src/app/(dashboard)`) has these sections:

- **Dashboard**: overview and financial-health insights
- **Transactions**: manual entry, category management, and "smart" free-text input parsed by an LLM (DeepSeek)
- **Budgets**: budget tracking (logic in `@financeos/core`)
- **Investments**: holdings, portfolio value charts, dividends, Trading 212 broker sync, market sentiment / fear & greed indicators
- **Subscriptions**: recurring payments, with recurring-transaction detection
- **Goals, Insurance, Tax, Reports, Settings**

Accounts and billing:

- Email/password auth via Supabase. All routes except `/`, `/auth/*`, `/pricing` and `/api/webhooks/*` require login.
- Paid plans via Stripe Checkout, with a webhook that updates the `subscriptions` table.

## Repository layout

pnpm workspace + Turborepo.

```
apps/
  web/              Next.js 15 app (App Router), Tauri v2 shell in src-tauri/
    e2e/            Playwright end-to-end tests
    scripts/        One-off scripts (Stripe product setup)
packages/
  core/             Pure domain logic (budgets, recurring detection, risk) + unit tests
  ai/               DeepSeek-backed helpers (smart parse, sentiment, fear & greed, policy analysis)
  db/               Supabase client / generated types
  ui/               Shared Radix-based UI components
supabase/
  migrations/       SQL schema migrations (apply in filename order)
data/               Static datasets (dividend aristocrats / kings)
```

## Setup

Requirements: Node.js 22 (see `.nvmrc`), pnpm 10 (`corepack enable`), a Supabase project. Stripe and DeepSeek accounts are needed for billing and the AI features.

```bash
pnpm install
cp apps/web/.env.local.example apps/web/.env.local   # then fill in values
```

### Environment variables

See `apps/web/.env.local.example`:

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth and data access (required) |
| `SUPABASE_SERVICE_ROLE_KEY` | Stripe webhook writes to `subscriptions` |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout and webhook verification |
| `STRIPE_BASIC_PRICE_ID`, `STRIPE_PRO_PRICE_ID` | Plan prices |
| `DEEPSEEK_API_KEY` | Smart transaction input and AI insights |
| `BROKER_ENCRYPTION_KEY` | Encrypts stored broker API keys |

Note: `next build` currently fails if `STRIPE_SECRET_KEY` is unset, because the Stripe client is created at module load.

### Database

Apply the SQL files in `supabase/migrations/` to your Supabase project in filename order, e.g. via the Supabase SQL editor, or with the Supabase CLI after `supabase link`:

```bash
supabase db push
```

There is no `supabase/config.toml` in the repo, so a local `supabase start` stack needs `supabase init` first.

**Caveat:** two migrations share the version prefix `00002_` (`00002_investment_enhancements.sql` and `00002_subscriptions.sql`). The Supabase CLI tracks migrations by version, so `supabase db push` hits a duplicate-version conflict with these files as-is; rename one (e.g. to a free version number) or apply these files manually in the SQL editor.

To regenerate TypeScript types from a linked project: `pnpm db:types`.

### Stripe (optional)

`apps/web/scripts/stripe-setup.ts` (run with a TS runner, e.g. `npx tsx apps/web/scripts/stripe-setup.ts`) reads `apps/web/.env.local`, creates Basic and Pro products/prices, and prints the `STRIPE_*_PRICE_ID` values to add to your env. Point a Stripe webhook at `/api/webhooks/stripe`.

## Usage

```bash
pnpm dev                                  # all workspace dev tasks via turbo (web on http://localhost:3000)
pnpm --filter @financeos/web dev          # web app only
pnpm --filter @financeos/web tauri:dev    # desktop shell around the dev server
pnpm build                                # turbo build
```

## Tests

```bash
pnpm --filter @financeos/core test        # unit tests (Vitest)
pnpm --filter @financeos/web test:e2e     # end-to-end tests (Playwright)
```

First run of the E2E suite: `pnpm --filter @financeos/web exec playwright install chromium`.

The E2E suite starts `next dev` on port 3100 (override with `E2E_PORT`) against a dummy Supabase URL, so it needs no real backend or secrets. It never reuses an already running dev server. It covers:

- public pages: landing page, navigation to pricing, login and signup forms
- auth guard: each top-level dashboard section (`/dashboard`, `/transactions`, `/budgets`, ...) redirects unauthenticated users to `/auth/login`
- auth forms: failed login and signup success/error, with Supabase auth responses mocked in the browser

Not covered yet: flows behind login (transactions, budgets, investments, ...). Those need a real Supabase instance for server-side session checks, e.g. a local Supabase stack seeded with a test user.

CI (`.github/workflows/ci.yml`) runs the core unit tests and the E2E suite on pushes to `main` and on pull requests.

Known issue: root `pnpm test` (`turbo test`) currently fails, because `@financeos/ai` has no test files and `@financeos/db` does not declare its dependency on `@financeos/core`. Use the filtered commands above.
