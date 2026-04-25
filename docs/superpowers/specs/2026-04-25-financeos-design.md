# FinanceOS — Design Specification

**Date:** 2026-04-25
**Status:** Approved
**Type:** Startup MVP

## Overview

FinanceOS is a unified personal finance tracker managing **Spending**, **Investing**, and **Insurance** in a single application. The key market differentiator is **insurance management** — no competitor currently offers dedicated insurance policy tracking, coverage gap analysis, or AI-powered policy document intelligence.

## Product Decisions

- **Target market:** Global from day one (multi-currency, localization)
- **MVP platform:** Web only (Tauri desktop Phase 2, React Native mobile Phase 3)
- **Data entry:** Manual + AI Smart Parse (no Plaid/bank sync for MVP)
- **Scope:** All four modules — Dashboard, Transactions, Insurance, Investments
- **Auth:** Supabase Auth (email + OAuth)

## Architecture

**Approach:** Turborepo monorepo with shared packages for future multi-platform support.

```
financeos/
├── apps/
│   ├── web/              # Next.js 14 (App Router) + Tailwind CSS
│   ├── desktop/          # Tauri v2 shell [Phase 2]
│   └── mobile/           # Expo React Native + NativeWind [Phase 3]
├── packages/
│   ├── ui/               # Shared components (Radix UI primitives + Tailwind)
│   ├── core/             # Business logic (risk engine, calculations, types)
│   ├── db/               # Supabase client, generated types, queries
│   └── ai/               # OpenAI + LangChain orchestration
├── supabase/
│   ├── migrations/       # SQL schema versions
│   └── functions/        # Edge Functions (AI proxy, risk calc)
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

### Data Flow

- Web App → Next.js API Routes → Supabase (Auth + DB + Edge Functions)
- Web App → Next.js API Routes → `packages/ai` → OpenAI API (via Edge Functions, keys stay server-side)
- Edge Functions → `packages/core` → Deterministic risk calculations

## Database Schema

PostgreSQL via Supabase. All tables use Row-Level Security (RLS) — users can only access their own data. All primary keys are UUIDs with `gen_random_uuid()` defaults.

### users

Extends Supabase Auth users with app-specific profile data.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK, references auth.users |
| email | text | UNIQUE, NOT NULL |
| display_name | text | |
| currency | text | DEFAULT 'USD' |
| risk_profile | enum(conservative, moderate, aggressive) | DEFAULT 'moderate' |
| locale | text | DEFAULT 'en' |
| created_at | timestamptz | DEFAULT now() |

### accounts

Financial accounts belonging to a user. Each account has its own currency.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → users, NOT NULL |
| name | text | NOT NULL |
| type | enum(bank, investment, insurance, credit, loan, cash) | NOT NULL |
| balance | numeric(15,2) | DEFAULT 0 |
| currency | text | DEFAULT 'USD' |
| is_active | boolean | DEFAULT true |
| created_at | timestamptz | DEFAULT now() |

### transactions

Individual transactions linked to accounts. The `source` field tracks data origin for future bank sync integration.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| account_id | uuid | FK → accounts, NOT NULL |
| amount | numeric(15,2) | NOT NULL |
| category | text | |
| vendor | text | |
| description | text | |
| date | date | NOT NULL |
| is_recurring | boolean | DEFAULT false |
| source | enum(manual, ai_parse, csv_import) | DEFAULT 'manual' |
| created_at | timestamptz | DEFAULT now() |

### insurance_policies

Insurance policies with AI-extracted data stored in `raw_text_summary` as JSONB.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → users, NOT NULL |
| provider | text | NOT NULL |
| type | enum(health, auto, home, life, umbrella, disability, travel) | NOT NULL |
| coverage_limit | numeric(15,2) | |
| premium_monthly | numeric(10,2) | |
| deductible | numeric(10,2) | |
| raw_text_summary | jsonb | AI-extracted structured data |
| exclusions | text[] | |
| renewal_date | date | |
| created_at | timestamptz | DEFAULT now() |

### investment_holdings

Individual holdings within investment accounts. Tracks cost basis for gain/loss calculations.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| account_id | uuid | FK → accounts, NOT NULL |
| ticker | text | NOT NULL |
| name | text | |
| shares | numeric(15,4) | NOT NULL |
| avg_cost_basis | numeric(15,2) | |
| current_price | numeric(15,2) | |
| asset_type | enum(stock, bond, etf, crypto, mutual_fund, other) | NOT NULL |
| last_updated | timestamptz | DEFAULT now() |

### ai_insights

AI-generated insights with severity levels and typed categorization.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → users, NOT NULL |
| insight_text | text | NOT NULL |
| type | enum(spending, risk, insurance, investment, general) | NOT NULL |
| severity | enum(info, warning, critical) | DEFAULT 'info' |
| data | jsonb | Structured insight payload |
| is_dismissed | boolean | DEFAULT false |
| created_at | timestamptz | DEFAULT now() |

### net_worth_snapshots

Daily snapshots for the "Net Worth over Time" chart. Generated by a scheduled Edge Function.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → users, NOT NULL |
| total_assets | numeric(15,2) | NOT NULL |
| total_liabilities | numeric(15,2) | NOT NULL |
| net_worth | numeric(15,2) | NOT NULL |
| snapshot_date | date | NOT NULL |

**Index:** UNIQUE(user_id, snapshot_date) — one snapshot per user per day.

## UI Layout

### Navigation

4 main sections accessible via top nav (desktop) and bottom tab bar (mobile):

1. **Dashboard** — Net worth cards, cash flow, coverage gap, AI insights panel, net worth chart
2. **Transactions** — Smart Parse bar, transaction list, category breakdown, recurring tracking
3. **Investments** — Holdings table, allocation chart, market sentiment stress score
4. **Insurance** — Policy list, policy upload analyzer, risk score, coverage adequacy

### Desktop Layout (≥1024px)

- Top navigation bar with logo, section links, and user avatar
- 3 hero metric cards: Total Net Worth, Monthly Cash Flow, Insurance Coverage Gap
- 2-column section: Net Worth over Time chart (2/3) + AI Insights panel (1/3)
- Smart Parse input bar at the bottom of the dashboard

### Mobile Layout (<768px)

- Single-stack metric cards
- Bottom tab bar: Home, Spend, Invest, Insure
- Compact Smart Input field

## AI Features

### Feature 1: Smart Parse (Transaction Entry)

**Flow:** Natural language input → LangChain chain on Edge Function → structured JSON → auto-fill form → user reviews and confirms.

**Technical details:**
- Uses GPT-4o-mini (cost-efficient for high-volume calls)
- LangChain chain with structured output parser
- Zod schema validates the AI response before acceptance
- Falls back to manual form if AI fails or is unavailable
- Rate limit: 20 parses/day per user

**Output schema:**
```typescript
{
  amount: number;
  category: string;
  vendor: string;
  date: string;       // ISO date
  description?: string;
  type: 'income' | 'expense';
}
```

### Feature 2: Insurance Policy Interpreter

**Flow:** Upload PDF or paste text → text extraction → GPT-4o extraction → user reviews structured data → saved to `insurance_policies`.

**Technical details:**
- Uses GPT-4o (complex extraction task)
- `pdf-parse` for text extraction from uploaded PDFs
- Zod schema validates extracted data (provider, coverage_limit, deductible, exclusions, renewal_date)
- Extracted data stored in `raw_text_summary` as JSONB, exclusions as text array
- Rate limit: 5 analyses/day per user

### Feature 3: Market Sentiment vs. Portfolio

**Flow:** Reads user tickers from `investment_holdings` → GPT-4o analyzes sector concentration + market context → returns stress score + narrative insight.

**Technical details:**
- Uses GPT-4o
- News context mocked via GPT's built-in knowledge for MVP (no external news API)
- Returns stress score (0-100), severity level, and narrative summary
- Stored in `ai_insights` with type='investment'

**Output schema:**
```typescript
{
  stress_score: number;      // 0-100
  severity: 'low' | 'medium' | 'high';
  summary: string;
  sector_breakdown: Record<string, { percentage: number; outlook: string }>;
}
```

### AI Guardrails

- All OpenAI calls go through Supabase Edge Functions — API keys never reach the client
- Every AI output validated against Zod schema — no unvalidated data enters the database
- Graceful degradation: Smart Parse → manual form, Policy Interpreter → manual form, Market Sentiment → "unavailable" with last known data
- Rate limiting per user to control costs

## Risk Engine

Lives in `packages/core/riskEngine.ts`. Pure deterministic calculations, no AI.

### Calculation 1: Runway Months

```
liquidAssets = sum(accounts where type IN ('bank', 'cash'))
monthlyBurn = average monthly expenses from transactions (last 3 months)
runwayMonths = liquidAssets / monthlyBurn
```

If `monthlyBurn = 0`, runway is `Infinity`.

### Calculation 2: Insurance Coverage Adequacy

```
totalCoverage = sum(insurance_policies.coverage_limit)
netWorth = totalAssets - totalLiabilities
recommendedCoverage = netWorth * 0.5
coverageGap = recommendedCoverage - totalCoverage
isAdequate = coverageGap <= 0
```

### Calculation 3: Overall Risk Score (0-100)

Weighted composite:

| Component | Weight | Calculation |
|---|---|---|
| Runway score | 40% | min(runwayMonths/6, 1) * 40 |
| Coverage score | 30% | (totalCoverage / recommendedCoverage) * 30 |
| Diversification | 20% | Sector concentration check (fewer sectors = lower score) |
| Debt ratio | 10% | Inverse of liabilities/assets ratio |

### Calculation 4: Risk Level Classification

| Score Range | Level |
|---|---|
| 0-25 | Critical |
| 26-50 | Warning |
| 51-75 | Moderate |
| 76-100 | Healthy |

## Tech Stack

### Frontend

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS + Radix UI primitives
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod
- **State:** TanStack Query (server state) + Zustand (client state)

### Backend & Data

- **Database:** Supabase PostgreSQL
- **Auth:** Supabase Auth (email + OAuth: Google, Apple)
- **API:** Next.js API Routes + Supabase Edge Functions
- **ORM:** Supabase JS client with generated types
- **File storage:** Supabase Storage (policy PDFs)
- **Migrations:** Supabase CLI + SQL migration files

### AI / ML

- **LLM:** OpenAI GPT-4o (complex tasks) + GPT-4o-mini (high-volume Smart Parse)
- **Orchestration:** LangChain.js
- **Output validation:** Zod structured output schemas
- **PDF handling:** pdf-parse

### DevOps & Tooling

- **Monorepo:** Turborepo
- **Package manager:** pnpm
- **Linting:** ESLint + Prettier
- **Testing:** Vitest (unit) + Playwright (e2e)
- **CI/CD:** GitHub Actions
- **Desktop (Phase 2):** Tauri v2
- **Mobile (Phase 3):** Expo SDK 50+ / React Native + NativeWind

## Competitor Differentiation

Based on research of YNAB, Monarch Money, Copilot Money, Empower, PocketGuard, Simplifi, Rocket Money, and Lunch Money:

1. **Insurance management** — no competitor offers this. FinanceOS covers policy tracking, coverage gap analysis, claims history, document vault, and adequacy scoring.
2. **Unified three-pillar approach** — Spending + Investing + Insurance in one app. Competitors cover at most two.
3. **AI-native architecture** — Natural language input, predictive risk scoring, cross-domain optimization, document intelligence. Competitors use AI mostly for basic categorization.
4. **Multi-currency global-first** — Only Lunch Money handles this well; massive underserved market.
5. **Open API access** — Future option for developer ecosystem and data portability.
