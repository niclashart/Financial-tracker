# Graph Report - Financial-tracker  (2026-12-26)

## Corpus Check
- 210 files · ~122,156 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 558 nodes · 658 edges · 28 communities detected
- Extraction: 69% EXTRACTED · 31% INFERRED · 0% AMBIGUOUS · INFERRED: 207 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 44|Community 44]]

## God Nodes (most connected - your core abstractions)
1. `createClient()` - 64 edges
2. `parseBody()` - 19 edges
3. `loadDashboard()` - 15 edges
4. `loadConverter()` - 13 edges
5. `StockDetailPage()` - 12 edges
6. `POST()` - 12 edges
7. `calculateRiskScore()` - 12 edges
8. `DashboardPage()` - 10 edges
9. `setCache()` - 10 edges
10. `fetchAll()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `DashboardPage()` --calls--> `trendSince()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/money.ts
- `createClient()` --calls--> `createClientClient()`  [INFERRED]
  apps/web/src/lib/supabase/server.ts → packages/db/src/index.ts
- `loadDashboard()` --calls--> `getTotalAssets()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `loadDashboard()` --calls--> `getTotalLiabilities()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `DashboardPage()` --calls--> `summarizeCashFlow()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/money.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (41): GET(), POST(), POST(), DELETE(), GET(), PATCH(), POST(), GET() (+33 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (38): loadDashboard(), toProfileCurrency(), aggregateHoldingsByTicker(), earliestDate(), InvestmentsPage(), withCurrentSpend(), convertAccounts(), convertCapitalGains() (+30 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (21): POST(), estimateToReplace(), isReportedByBroker(), planDividends(), sharesOn(), removeEstimatedDividend(), describeTrade(), parseTrade() (+13 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (17): buildDashboardHealth(), buildDashboardInsights(), clamp(), DashboardPage(), daysAgo(), formatSignedPercent(), rowsOf(), toDateKey() (+9 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (9): bucketTimestamp(), buildValidTransactionsByTicker(), currentSharesByTicker(), formatDate(), toDay(), describe(), load(), bannerContent() (+1 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (11): POST(), getDailyCacheKey(), POST(), guardAiRequest(), POST(), POST(), generateFearGreedIndex(), analyzeMarketSentiment() (+3 more)

### Community 6 - "Community 6"
Cohesion: 0.15
Nodes (9): canAccess(), requiredAccess(), resolveAccess(), isPublicPath(), getSubscription(), createClientClient(), createServerClient(), middleware() (+1 more)

### Community 7 - "Community 7"
Cohesion: 0.19
Nodes (10): POST(), mapStatus(), prepareCheckout(), subscriptionFields(), syncSubscription(), toIso(), POST(), subscriptionIdOf() (+2 more)

### Community 8 - "Community 8"
Cohesion: 0.23
Nodes (10): POST(), ids(), detectType(), findColumn(), findIdColumn(), normalizeHeaders(), parseDividends(), parseOrders() (+2 more)

### Community 9 - "Community 9"
Cohesion: 0.25
Nodes (12): POST(), calculateCoverageGap(), calculateDebtRatioScore(), calculateDiversificationScore(), calculateRiskScore(), calculateRunwayMonths(), classifyRiskLevel(), getInvestmentHoldingsValue() (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (9): POST(), detectCurrentRecurring(), detectRecurring(), estimateNextDue(), estimatePeriod(), groupByVendor(), normalizeVendor(), roundAmount() (+1 more)

### Community 11 - "Community 11"
Cohesion: 0.33
Nodes (7): DELETE(), GET(), parseStoredCredentials(), POST(), decrypt(), encrypt(), getEncryptionKey()

### Community 12 - "Community 12"
Cohesion: 0.33
Nodes (2): getEventsForDay(), handleDayClick()

### Community 13 - "Community 13"
Cohesion: 0.4
Nodes (2): handleSync(), saveCurrentKey()

### Community 14 - "Community 14"
Cohesion: 0.47
Nodes (4): BudgetCard(), getBudgetColor(), getBudgetProgress(), getBudgetStatus()

### Community 15 - "Community 15"
Cohesion: 0.5
Nodes (3): calculateDividendYield(), GET(), normalizeSummaryDividendYield()

### Community 17 - "Community 17"
Cohesion: 0.5
Nodes (2): getGaugeColor(), getGaugeGradient()

### Community 18 - "Community 18"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 19 - "Community 19"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 20 - "Community 20"
Cohesion: 0.5
Nodes (1): GET()

### Community 21 - "Community 21"
Cohesion: 0.5
Nodes (2): GET(), safeNextPath()

### Community 27 - "Community 27"
Cohesion: 0.67
Nodes (2): hostFromLogoUrl(), logoCandidates()

### Community 32 - "Community 32"
Cohesion: 0.5
Nodes (2): run(), main()

### Community 33 - "Community 33"
Cohesion: 1.0
Nodes (2): nextMonthKey(), normalizeMonthKey()

### Community 35 - "Community 35"
Cohesion: 1.0
Nodes (2): buildNetWorthSeries(), daysBefore()

### Community 39 - "Community 39"
Cohesion: 1.0
Nodes (2): buildExposureRows(), holdingValue()

### Community 42 - "Community 42"
Cohesion: 1.0
Nodes (2): BudgetForm(), currentMonthKey()

### Community 44 - "Community 44"
Cohesion: 1.0
Nodes (2): handleCreate(), handleKeyDown()

## Knowledge Gaps
- **Thin community `Community 12`** (7 nodes): `DividendCalendar.tsx`, `getEventsForDay()`, `handleDayClick()`, `isCurrentMonth()`, `isToday()`, `nextMonth()`, `prevMonth()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 13`** (6 nodes): `BrokerSettings.tsx`, `handleDeleteKey()`, `handleSaveKey()`, `handleSync()`, `loadHistory()`, `saveCurrentKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (5 nodes): `FearGreedCard.tsx`, `getGaugeColor()`, `getGaugeGradient()`, `getGaugePoint()`, `handleAnalyze()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (4 nodes): `route.ts`, `route.ts`, `GET()`, `isDividendRelated()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (4 nodes): `route.ts`, `safe-redirect.ts`, `GET()`, `safeNextPath()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 27`** (4 nodes): `CompanyLogo.tsx`, `CompanyLogo()`, `hostFromLogoUrl()`, `logoCandidates()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 32`** (4 nodes): `lib.rs`, `main.rs`, `run()`, `main()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 33`** (3 nodes): `page.tsx`, `nextMonthKey()`, `normalizeMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (3 nodes): `net-worth.ts`, `buildNetWorthSeries()`, `daysBefore()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 39`** (3 nodes): `PortfolioXRay.tsx`, `buildExposureRows()`, `holdingValue()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 42`** (3 nodes): `BudgetForm.tsx`, `BudgetForm()`, `currentMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 44`** (3 nodes): `CreateAccountForm.tsx`, `handleCreate()`, `handleKeyDown()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createClient()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 21`?**
  _High betweenness centrality (0.227) - this node is a cross-community bridge._
- **Why does `DashboardPage()` connect `Community 3` to `Community 0`, `Community 1`, `Community 9`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Why does `firstCandidate()` connect `Community 1` to `Community 4`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 63 inferred relationships involving `createClient()` (e.g. with `InvestmentsPage()` and `ImportPage()`) actually correct?**
  _`createClient()` has 63 INFERRED edges - model-reasoned connections that need verification._
- **Are the 18 inferred relationships involving `parseBody()` (e.g. with `POST()` and `PATCH()`) actually correct?**
  _`parseBody()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `loadDashboard()` (e.g. with `createClient()` and `fetchAll()`) actually correct?**
  _`loadDashboard()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `loadConverter()` (e.g. with `InvestmentsPage()` and `StockDetailPage()`) actually correct?**
  _`loadConverter()` has 12 INFERRED edges - model-reasoned connections that need verification._