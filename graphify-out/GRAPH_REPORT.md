# Graph Report - Financial-tracker  (2026-04-30)

## Corpus Check
- 152 files · ~104,469 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 404 nodes · 419 edges · 29 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 84 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 41|Community 41]]

## God Nodes (most connected - your core abstractions)
1. `createClient()` - 50 edges
2. `calculateRiskScore()` - 13 edges
3. `POST()` - 10 edges
4. `DashboardPage()` - 8 edges
5. `setCache()` - 8 edges
6. `StockDetailPage()` - 7 edges
7. `withRetry()` - 7 edges
8. `getQuote()` - 7 edges
9. `getProfile()` - 6 edges
10. `parseT212Csv()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `DashboardPage()` --calls--> `getTotalAssets()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `DashboardPage()` --calls--> `getTotalLiabilities()`  [INFERRED]
  apps/web/src/app/(dashboard)/dashboard/page.tsx → packages/core/src/riskEngine.ts
- `createClient()` --calls--> `createClientClient()`  [INFERRED]
  apps/web/src/lib/supabase/server.ts → packages/db/src/index.ts
- `middleware()` --calls--> `createServerClient()`  [INFERRED]
  apps/web/src/middleware.ts → packages/db/src/index.ts
- `InsurancePage()` --calls--> `calculateRiskScore()`  [INFERRED]
  apps/web/src/app/(dashboard)/insurance/page.tsx → packages/core/src/riskEngine.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (35): GET(), POST(), DELETE(), GET(), normalizeMonthKey(), PATCH(), POST(), toDateKey() (+27 more)

### Community 1 - "Community 1"
Cohesion: 0.19
Nodes (17): GET(), getChart(), getDividends(), getEvents(), getExchangeRate(), getNews(), getProfile(), getQuote() (+9 more)

### Community 2 - "Community 2"
Cohesion: 0.15
Nodes (14): syncDividendTransactions(), formatTrading212Error(), GET(), parseStoredCredentials(), POST(), buildAuthorizationHeader(), buildUrl(), fetchDividends() (+6 more)

### Community 3 - "Community 3"
Cohesion: 0.21
Nodes (13): InsurancePage(), POST(), calculateCoverageGap(), calculateDebtRatioScore(), calculateDiversificationScore(), calculateRiskScore(), calculateRunwayMonths(), classifyRiskLevel() (+5 more)

### Community 4 - "Community 4"
Cohesion: 0.16
Nodes (4): bucketTimestamp(), buildValidTransactionsByTicker(), currentSharesByTicker(), toDay()

### Community 5 - "Community 5"
Cohesion: 0.27
Nodes (8): buildDashboardInsights(), buildNetWorthChartData(), DashboardPage(), toDateKey(), formatDailyMove(), formatPercent(), PortfolioInsights(), formatCurrency()

### Community 6 - "Community 6"
Cohesion: 0.33
Nodes (8): POST(), detectType(), findColumn(), normalizeHeaders(), parseDividends(), parseOrders(), parsePositions(), parseT212Csv()

### Community 7 - "Community 7"
Cohesion: 0.33
Nodes (7): DELETE(), GET(), parseStoredCredentials(), POST(), decrypt(), encrypt(), getEncryptionKey()

### Community 8 - "Community 8"
Cohesion: 0.36
Nodes (7): POST(), detectRecurring(), estimateNextDue(), estimatePeriod(), groupByVendor(), normalizeVendor(), roundAmount()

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

### Community 14 - "Community 14"
Cohesion: 0.5
Nodes (3): getDailyCacheKey(), POST(), generateFearGreedIndex()

### Community 16 - "Community 16"
Cohesion: 0.5
Nodes (2): getGaugeColor(), getGaugeGradient()

### Community 17 - "Community 17"
Cohesion: 0.5
Nodes (2): POST(), analyzePolicy()

### Community 18 - "Community 18"
Cohesion: 0.5
Nodes (1): GET()

### Community 19 - "Community 19"
Cohesion: 0.5
Nodes (2): POST(), smartParse()

### Community 20 - "Community 20"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 21 - "Community 21"
Cohesion: 0.67
Nodes (2): calculateDividendYield(), normalizeSummaryDividendYield()

### Community 26 - "Community 26"
Cohesion: 0.67
Nodes (2): hostFromLogoUrl(), logoCandidates()

### Community 31 - "Community 31"
Cohesion: 0.5
Nodes (2): run(), main()

### Community 32 - "Community 32"
Cohesion: 0.5
Nodes (2): POST(), analyzeMarketSentiment()

### Community 33 - "Community 33"
Cohesion: 1.0
Nodes (2): nextMonthKey(), normalizeMonthKey()

### Community 34 - "Community 34"
Cohesion: 1.0
Nodes (2): POST(), stripeTimestampToIso()

### Community 37 - "Community 37"
Cohesion: 1.0
Nodes (2): fmt(), KeyStatistics()

### Community 39 - "Community 39"
Cohesion: 1.0
Nodes (2): buildExposureRows(), holdingValue()

### Community 41 - "Community 41"
Cohesion: 1.0
Nodes (2): BudgetForm(), currentMonthKey()

## Knowledge Gaps
- **Thin community `Community 9`** (7 nodes): `DividendCalendar.tsx`, `getEventsForDay()`, `handleDayClick()`, `isCurrentMonth()`, `isToday()`, `nextMonth()`, `prevMonth()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (6 nodes): `BrokerSettings.tsx`, `handleDeleteKey()`, `handleSaveKey()`, `handleSync()`, `loadHistory()`, `saveCurrentKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (5 nodes): `FearGreedCard.tsx`, `getGaugeColor()`, `getGaugeGradient()`, `getGaugePoint()`, `handleAnalyze()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (4 nodes): `POST()`, `route.ts`, `policyAnalyzer.ts`, `analyzePolicy()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (4 nodes): `route.ts`, `route.ts`, `GET()`, `isDividendRelated()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (4 nodes): `route.ts`, `smartParse.ts`, `POST()`, `smartParse()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (4 nodes): `route.ts`, `calculateDividendYield()`, `GET()`, `normalizeSummaryDividendYield()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 26`** (4 nodes): `CompanyLogo.tsx`, `CompanyLogo()`, `hostFromLogoUrl()`, `logoCandidates()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 31`** (4 nodes): `lib.rs`, `main.rs`, `run()`, `main()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 32`** (4 nodes): `route.ts`, `POST()`, `marketSentiment.ts`, `analyzeMarketSentiment()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 33`** (3 nodes): `page.tsx`, `nextMonthKey()`, `normalizeMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 34`** (3 nodes): `route.ts`, `POST()`, `stripeTimestampToIso()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 37`** (3 nodes): `KeyStatistics.tsx`, `fmt()`, `KeyStatistics()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 39`** (3 nodes): `PortfolioXRay.tsx`, `buildExposureRows()`, `holdingValue()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 41`** (3 nodes): `BudgetForm.tsx`, `BudgetForm()`, `currentMonthKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createClient()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 12`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Why does `POST()` connect `Community 2` to `Community 0`, `Community 7`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `DashboardPage()` connect `Community 5` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Are the 49 inferred relationships involving `createClient()` (e.g. with `InvestmentsPage()` and `ImportPage()`) actually correct?**
  _`createClient()` has 49 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `calculateRiskScore()` (e.g. with `InsurancePage()` and `POST()`) actually correct?**
  _`calculateRiskScore()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `POST()` (e.g. with `createClient()` and `syncDividendTransactions()`) actually correct?**
  _`POST()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `DashboardPage()` (e.g. with `createClient()` and `getTotalAssets()`) actually correct?**
  _`DashboardPage()` has 4 INFERRED edges - model-reasoned connections that need verification._