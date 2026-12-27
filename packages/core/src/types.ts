// Shared types for FinanceOS

export type RiskProfile = 'conservative' | 'moderate' | 'aggressive';
export type AccountType = 'bank' | 'investment' | 'insurance' | 'credit' | 'loan' | 'cash' | 'broker';
export type InsuranceType = 'health' | 'auto' | 'home' | 'life' | 'umbrella' | 'disability' | 'travel';
export type AssetType =
  | 'stock'
  | 'bond'
  | 'etf'
  | 'crypto'
  | 'mutual_fund'
  | 'gold'
  | 'silver'
  | 'copper'
  | 'art'
  | 'collectible'
  | 'other';
export type InsightType = 'spending' | 'risk' | 'insurance' | 'investment' | 'general';
export type InsightSeverity = 'info' | 'warning' | 'critical';
export type TransactionSource = 'manual' | 'ai_parse' | 'csv_import' | 'dividend_sync';
export type RiskLevel = 'critical' | 'warning' | 'moderate' | 'healthy';

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  currency: string;
  risk_profile: RiskProfile;
  locale: string;
  created_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  is_active: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  account_id: string;
  amount: number;
  category: string | null;
  vendor: string | null;
  description: string | null;
  date: string;
  is_recurring: boolean;
  source: TransactionSource;
  created_at: string;
}

export interface InsurancePolicy {
  id: string;
  user_id: string;
  provider: string;
  type: InsuranceType;
  coverage_limit: number | null;
  premium_monthly: number | null;
  deductible: number | null;
  raw_text_summary: Record<string, unknown> | null;
  exclusions: string[] | null;
  renewal_date: string | null;
  created_at: string;
}

export interface InvestmentHolding {
  id: string;
  account_id: string;
  ticker: string;
  name: string | null;
  shares: number;
  avg_cost_basis: number | null;
  current_price: number | null;
  /** Currency of avg_cost_basis and current_price; null means the profile currency. */
  currency: string | null;
  asset_type: AssetType;
  last_updated: string;
  purchase_date: string | null;
  notes: string | null;
}

export interface StockQuote {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  currency: string;
  marketCap: number | null;
  volume: number | null;
  avgVolume: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  peRatio: number | null;
  eps: number | null;
  dividendYield: number | null;
  dividendRate: number | null;
  exDividendDate: string | null;
  payoutRatio: number | null;
  beta: number | null;
  open: number | null;
  previousClose: number | null;
}

export interface StockChartData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CompanyProfile {
  ticker: string;
  name: string;
  description: string | null;
  sector: string | null;
  industry: string | null;
  employees: number | null;
  website: string | null;
  country: string | null;
  currency: string;
  logo: string | null;
}

export interface TickerSearchResult {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
  thumbnail: string | null;
  logo: string | null;
}

export interface DividendData {
  currentYield: number | null;
  annualPayout: number | null;
  payoutRatio: number | null;
  exDate: string | null;
  payDate: string | null;
  history: { date: string; amount: number }[];
}

export interface CalendarEvent {
  type: 'earnings' | 'ex_dividend' | 'dividend_payment';
  date: string;
  description: string;
}

export interface NewsArticle {
  id: string;
  ticker: string;
  title: string;
  publisher: string;
  url: string;
  publishedAt: string;
  imageUrl: string | null;
  relatedTickers: string[];
}

export type ChartRange = '1D' | '5D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y' | 'MAX';

export interface AiInsight {
  id: string;
  user_id: string;
  insight_text: string;
  type: InsightType;
  severity: InsightSeverity;
  data: Record<string, unknown> | null;
  is_dismissed: boolean;
  created_at: string;
}

export interface NetWorthSnapshot {
  id: string;
  user_id: string;
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  snapshot_date: string;
}

// --- Tier 1: Daily Engagement ---

export type RecurringPeriod = 'weekly' | 'monthly' | 'yearly';
export type NotificationType = 'budget_threshold' | 'bill_reminder' | 'unusual_spending' | 'goal_milestone';

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  month: string;
  created_at: string;
}

export interface BudgetWithSpend extends Budget {
  current_spend: number;
}

export interface RecurringItem {
  id: string;
  user_id: string;
  vendor_name: string;
  amount: number;
  category: string | null;
  period: RecurringPeriod;
  next_due_date: string | null;
  last_seen_date: string | null;
  is_active: boolean;
  logo_url: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  emoji: string;
  created_at: string;
}

// --- Categories ---

export type CategoryType = 'income' | 'expense' | 'both';

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  is_system: boolean;
  sort_order: number;
  created_at: string;
}

export interface CategoryRule {
  id: string;
  user_id: string;
  vendor_pattern: string;
  category_id: string;
  priority: number;
  created_at: string;
}
