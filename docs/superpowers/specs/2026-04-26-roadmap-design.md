# FinanceOS Product Roadmap — Medium-Term (1-2 Months)

**Date:** 2026-04-26
**Target user:** Personal + family
**Priority:** Daily engagement
**Timeline:** 8 weeks, 3 tiers

---

## Architecture Strategy

### Database
New tables: `budgets`, `recurring_items`, `notifications`, `savings_goals`, `households`, `household_members`. All with RLS. Migrations numbered sequentially from current state.

### Package changes
- `@financeos/core` — budget calculation logic, recurring detection algorithm, goal progress math
- `@financeos/ai` — recurring pattern detection via LLM, spending forecast model
- `@financeos/db` — new table types, household queries
- `apps/web` — new pages, components, API routes

### Key decisions
- **Notifications:** Supabase Edge Functions (cron every 6h) + web push API. No third-party service.
- **Household sharing:** Shared household row with member references. RLS policies grant access via household membership, not direct user ownership.
- **Recurring detection:** Run client-side on transaction list load initially. Move to background Edge Function later.
- **Budget system:** Simple monthly envelope model. No roll-over in v1.
- **Onboarding:** Guided but optional. "Skip for now" always available.

---

## Tier 1: Daily Engagement (Weeks 1-3)

### 1.1 Budget System

**Model:** Monthly envelopes. Each budget = category + amount + month.

**DB table: `budgets`**
- id, user_id, category, monthly_limit (numeric), month (date), created_at
- Unique on (user_id, category, month)
- `current_spend` computed via query (sum transactions for category/month), not stored

**Pages/components:**
- `/budgets` page — grid of category cards with progress bars
- `BudgetCard` — circular progress + amount + category icon
- `BudgetForm` — create/edit budget (category picker + amount input)
- Budget summary widget on dashboard

**Interaction:**
- User sets monthly limit per category
- Progress bar fills as transactions accrue
- Color shifts: green → yellow (75%) → red (100%+)
- Click card → filtered transaction list for that category/month
- Month navigation (prev/next)

**Out of scope:** Roll-over, multi-period budgets, shared household budgets.

### 1.2 Recurring & Subscriptions Tracker

**Detection:** Scan last 90 days of transactions. Group by (vendor_name, rounded_amount, approximate_periodicity). Flag groups with 2+ occurrences at similar intervals as recurring.

**DB table: `recurring_items`**
- id, user_id, vendor_name, amount, category, period (weekly/monthly/yearly), next_due_date, last_seen_date, is_active, created_at

**Pages/components:**
- `/subscriptions` page — list of detected recurring items
- `RecurringCard` — vendor, amount, period, next due, yearly total
- Monthly subscription total summary card
- User confirms/rejects detected items, manually adds missed ones

**Detection runs on demand** (page load or manual trigger). User confirms before items become active. No auto-categorization of new transactions.

### 1.3 Notification System

**Architecture:** Supabase Edge Function (cron every 6h) checks conditions → inserts into `notifications` table → frontend polls on load.

**DB table: `notifications`**
- id, user_id, type, title, message, metadata (jsonb), read (bool), created_at

**Notification types (v1):**
- `budget_threshold` — spending hit 75% or 100% of budget
- `bill_reminder` — recurring item due in 3 days
- `unusual_spending` — category spend >150% of 3-month average
- `goal_milestone` — savings goal hit 25/50/75/100%

**Frontend:**
- Bell icon in nav with unread count badge
- Dropdown notification list
- Mark as read / dismiss

**Out of scope:** Push notifications, email alerts, SMS. In-app only in v1.

### 1.4 Savings Goals

**DB table: `savings_goals`**
- id, user_id, name, target_amount, current_amount, deadline (nullable), icon/emoji, created_at

**Pages/components:**
- `/goals` page — list of goals with progress
- `GoalCard` — visual progress ring, amount, deadline countdown
- `GoalForm` — create/edit goal
- Quick "add to goal" action from dashboard

**Funding:** Manual updates. User enters amount added to goal. No auto-linking to accounts.

**Dashboard widget:** Top 3 goals with progress.

---

## Tier 2: Fill Gaps (Weeks 3-6)

### 2.1 Family/Household Sharing

**Model:** Household is a shared entity. Members join via invite code.

**DB tables:**

`households`
- id, name, created_by, created_at

`household_members`
- id, household_id, user_id, role (owner/admin/member), joined_at

**RLS change:** Household members can read/write shared accounts, view household budgets, see shared transactions. Personal accounts remain private by default.

**Pages/components:**
- `/household` settings page — invite link, member list, role management
- Household toggle in nav — switch between "personal" and "household" view
- Shared dashboard variant — combined metrics, per-member spending breakdown
- Split expense action — mark transaction as split, assign portions to members

**Scope:** Shared view + shared budgets + split expenses. Insurance policies and investment holdings stay personal.

### 2.2 Onboarding Wizard

**Flow:** 4-step wizard on first login (accessible from settings).

1. **Profile basics** — display name, currency, locale
2. **Accounts setup** — add first bank/investment account or broker connection
3. **Budget quickstart** — pick top 5 categories, set initial monthly limits
4. **Goal starter** — add first savings goal

**Technical:**
- `/onboarding` route with step-based UI
- `onboarding_completed` flag in `profiles` table
- Redirect from dashboard if not completed
- Progress bar, "Skip for now" on each step

### 2.3 Enhanced Dashboard

**Changes to `/` page:**
- Widget grid with reorder (persist layout in localStorage)
- New widgets:
  - Budget overview — top 5 budgets with mini progress bars
  - Upcoming bills — next 5 recurring items by due date
  - Goal progress — top 3 savings goals
  - Cash flow chart — income vs expenses, last 6 months
  - Spending breakdown — donut chart by category (current month)
- Quick actions bar — "Add transaction", "Add to goal", "Set budget" buttons

**Fixed widget set, reorder only.** No full drag-and-drop layout engine.

---

## Tier 3: Polish & Growth (Weeks 6-8)

### 3.1 Data Export

**Formats:** CSV and PDF.

**Export scopes:**
- Transactions (date range, account filter)
- Budget report (monthly summary)
- Tax summary — income vs deductible categories, yearly totals

**Implementation:**
- CSV: server-side generation, direct download
- PDF: `@react-pdf/renderer` or Edge Function with template library
- Export button in page headers (transactions, budgets)
- Date range picker modal before export

**Manual trigger only.** No scheduled/auto-export.

### 3.2 Mobile Responsive Overhaul

**Scope:** Audit all pages for mobile breakpoints. Fix touch targets, navigation, data tables.

**Key areas:**
- Bottom tab navigation on mobile (replaces sidebar)
- Responsive data tables — card view on small screens
- Touch-friendly forms — larger inputs, better spacing
- Dashboard widgets stack vertically on mobile
- Slide-out sheets instead of modals on mobile
- Chart touch gestures for zoom/pan

**Same codebase, better breakpoints.** No separate mobile app.

### 3.3 Cash Flow Forecasting

**Model:** Analyze last 3 months per category. Project based on:
- Recurring items (known future amounts)
- Average category spend (variable expenses)
- Confirmed upcoming transactions

**Output:** Projected monthly spend, savings estimate, negative balance warnings.

**Placement:** Dashboard widget + `/forecast` page.

**AI component:** Optional DeepSeek integration for natural language summary. Arithmetic fallback.

**Forecasts from transaction history only.** No bank balance integration.

---

## Dependency Graph

```
Tier 1 (parallel within):
  Budgets ─────────────┐
  Recurring tracker ───┤──→ Notifications (needs budgets + recurring)
  Savings goals ───────┘

Tier 2 (sequential after Tier 1):
  Household sharing (standalone)
  Onboarding wizard (references budgets, goals, accounts)
  Enhanced dashboard (references all Tier 1 widgets)

Tier 3 (parallel, after Tier 2):
  Data export (standalone)
  Mobile overhaul (standalone)
  Cash flow forecasting (needs recurring + budgets)
```

## Estimated Effort

| Tier | Features | Weeks | Complexity |
|------|----------|-------|------------|
| 1 | Budgets, recurring, notifications, goals | 3 | Medium |
| 2 | Household, onboarding, dashboard | 3 | Medium-high |
| 3 | Export, mobile, forecasting | 2 | Low-medium |

## New Database Tables Summary

| Table | Tier | Purpose |
|-------|------|---------|
| `budgets` | 1 | Monthly category budgets |
| `recurring_items` | 1 | Detected recurring charges |
| `notifications` | 1 | In-app notification queue |
| `savings_goals` | 1 | User savings targets |
| `households` | 2 | Shared household entity |
| `household_members` | 2 | Household membership + roles |
