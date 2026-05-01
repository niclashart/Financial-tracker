# Graph Report - Financial-tracker  (2026-05-01)

## Corpus Check
- 174 files · ~113,465 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 455 nodes · 466 edges · 31 communities detected
- Extraction: 79% EXTRACTED · 21% INFERRED · 0% AMBIGUOUS · INFERRED: 97 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 45|Community 45]]

## God Nodes (most connected - your core abstractions)
1. `createClient()` - 60 edges
2. `calculateRiskScore()` - 13 edges
3. `POST()` - 10 edges
4. `DashboardPage()` - 9 edges
5. `setCache()` - 8 edges
6. `StockDetailPage()` - 7 edges
7. `withRetry()` - 7 edges
8. `getQuote()` - 7 edges
9. `formatCurrency()` - 7 edges
10. `getProfile()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `createClient()` --calls--> `createClientClient()`  [INFERRED]
  apps/web/src/lib/supabase/server.ts → packages/db/src/index.ts
- `DashboardPage()` --calls--> `getTotalAssets()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `DashboardPage()` --calls--> `getTotalLiabilities()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `createClient()` --calls--> `createServerClient()`  [INFERRED]
  apps/web/src/lib/supabase/server.ts → packages/db/src/index.ts
- `middleware()` --calls--> `createServerClient()`  [INFERRED]
  apps/web/src/middleware.ts → packages/db/src/index.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (40): POST(), DELETE(), GET(), normalizeMonthKey(), PATCH(), POST(), toDateKey(), GET() (+32 more)

### Community 1 - "Community 1"
Cohesion: 0.19
Nodes (17): GET(), getChart(), getDividends(), getEvents(), getExchangeRate(), getNews(), getProfile(), getQuote() (+9 more)

### Community 2 - "Community 2"
Cohesion: 0.15
Nodes (13): buildDashboardHealth(), buildDashboardInsights(), buildNetWorthChartData(), clamp(), DashboardPage(), formatSignedPercent(), toDateKey(), formatDailyMove() (+5 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (14): syncDividendTransactions(), formatTrading212Error(), GET(), parseStoredCredentials(), POST(), buildAuthorizationHeader(), buildUrl(), fetchDividends() (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.21
Nodes (13): InsurancePage(), POST(), calculateCoverageGap(), calculateDebtRatioScore(), calculateDiversificationScore(), calculateRiskScore(), calculateRunwayMonths(), classifyRiskLevel() (+5 more)

### Community 5 - "Community 5"
Cohesion: 0.16
Nodes (4): bucketTimestamp(), buildValidTransactionsByTicker(), currentSharesByTicker(), toDay()

### Community 6 - "Community 6"
Cohesion: 0.33
Nodes (8): POST(), detectType(), findColumn(), normalizeHeaders(), parseDividends(), parseOrders(), parsePositions(), parseT212Csv()

### Community 7 - "Community 7"
Cohesion: 0.36
Nodes (7): POST(), detectRecurring(), estimateNextDue(), estimatePeriod(), groupByVendor(), normalizeVendor(), roundAmount()

### Community 8 - "Community 8"
Cohesion: 0.33
Nodes (7): DELETE(), GET(), parseStoredCredentials(), POST(), decrypt(), encrypt(), getEncryptionKey()

### Community 9 - "Community 9"
Cohesion: 0.33
Nodes (2): getEventsForDay(), handleDayClick()

### Community 10 - "Community 10"
Cohesion: 0.4
Nodes (2): handleSync(), saveCurrentKey()

### Community 11 - "Community 11"
Cohesion: 0.47
Nodes (4): BudgetCard(), getBudgetColor(), getBudgetProgress(), getBudgetStatus()

### Community 12 - "Community 12"
Cohesion: 0.6
Nodes (3): aggregateHoldingsByTicker(), earliestDate(), InvestmentsPage()

### Community 13 - "Community 13"
Cohesion: 0.5
Nodes (3): calculateDividendYield(), GET(), normalizeSummaryDividendYield()

### Community 15 - "Community 15"
Cohesion: 0.5
Nodes (2): getGaugeColor(), getGaugeGradient()

### Community 16 - "Community 16"
Cohesion: 0.5
Nodes (3): getDailyCacheKey(), POST(), generateFearGreedIndex()

### Community 17 - "Community 17"
Cohesion: 0.4
Nodes (3): createClientClient(), createServerClient(), middleware()

### Community 18 - "Community 18"
Cohesion: 0.67
Nodes (2): GET(), POST()

### Community 19 - "Community 19"
Cohesion: 0.5
Nodes (2): POST(), analyzePolicy()

### Community 20 - "Community 20"
Cohesion: 0.5
Nodes (2): POST(), analyzeMarketSentiment()

### Community 21 - "Community 21"
Cohesion: 0.5
Nodes (2): POST(), smartParse()

### Community 22 - "Community 22"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 23 - "Community 23"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 24 - "Community 24"
Cohesion: 0.5
Nodes (1): GET()

### Community 29 - "Community 29"
Cohesion: 0.67
Nodes (2): hostFromLogoUrl(), logoCandidates()

### Community 35 - "Community 35"
Cohesion: 0.5
Nodes (2): run(), main()

### Community 36 - "Community 36"
Cohesion: 1.0
Nodes (2): nextMonthKey(), normalizeMonthKey()

### Community 37 - "Community 37"
Cohesion: 1.0
Nodes (2): POST(), stripeTimestampToIso()

### Community 40 - "Community 40"
Cohesion: 1.0
Nodes (2): fmt(), KeyStatistics()

### Community 42 - "Community 42"
Cohesion: 1.0
Nodes (2): buildExposureRows(), holdingValue()

### Community 45 - "Community 45"
Cohesion: 1.0
Nodes (2): BudgetForm(), currentMonthKey()

## Knowledge Gaps
- **Thin community `Community 9`** (7 nodes): `DividendCalendar.tsx`, `getEventsForDay()`, `handleDayClick()`, `isCurrentMonth()`, `isToday()`, `nextMonth()`, `prevMonth()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (6 nodes): `BrokerSettings.tsx`, `handleDeleteKey()`, `handleSaveKey()`, `handleSync()`, `loadHistory()`, `saveCurrentKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 15`** (5 nodes): `FearGreedCard.tsx`, `getGaugeColor()`, `getGaugeGradient()`, `getGaugePoint()`, `handleAnalyze()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (4 nodes): `GET()`, `POST()`, `route.ts`, `route.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (4 nodes): `POST()`, `route.ts`, `policyAnalyzer.ts`, `analyzePolicy()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (4 nodes): `route.ts`, `POST()`, `marketSentiment.ts`, `analyzeMarketSentiment()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (4 nodes): `route.ts`, `smartParse.ts`, `POST()`, `smartParse()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (4 nodes): `route.ts`, `route.ts`, `GET()`, `isDividendRelated()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 29`** (4 nodes): `CompanyLogo.tsx`, `CompanyLogo()`, `hostFromLogoUrl()`, `logoCandidates()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (4 nodes): `lib.rs`, `main.rs`, `run()`, `main()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 36`** (3 nodes): `page.tsx`, `nextMonthKey()`, `normalizeMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 37`** (3 nodes): `route.ts`, `POST()`, `stripeTimestampToIso()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 40`** (3 nodes): `KeyStatistics.tsx`, `fmt()`, `KeyStatistics()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 42`** (3 nodes): `PortfolioXRay.tsx`, `buildExposureRows()`, `holdingValue()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 45`** (3 nodes): `BudgetForm.tsx`, `BudgetForm()`, `currentMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createClient()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 8`, `Community 12`, `Community 17`, `Community 18`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Why does `DashboardPage()` connect `Community 2` to `Community 0`, `Community 4`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Why does `POST()` connect `Community 3` to `Community 0`, `Community 8`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 59 inferred relationships involving `createClient()` (e.g. with `InvestmentsPage()` and `ImportPage()`) actually correct?**
  _`createClient()` has 59 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `calculateRiskScore()` (e.g. with `InsurancePage()` and `POST()`) actually correct?**
  _`calculateRiskScore()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `POST()` (e.g. with `createClient()` and `syncDividendTransactions()`) actually correct?**
  _`POST()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `DashboardPage()` (e.g. with `createClient()` and `getTotalAssets()`) actually correct?**
  _`DashboardPage()` has 4 INFERRED edges - model-reasoned connections that need verification._