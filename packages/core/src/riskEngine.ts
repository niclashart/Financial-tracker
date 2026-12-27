import type { Account, InsurancePolicy, InvestmentHolding, RiskLevel } from './types';

// --- Input types for risk engine calculations ---

export interface RiskEngineInput {
  accounts: Account[];
  insurancePolicies: InsurancePolicy[];
  investmentHoldings: InvestmentHolding[];
  monthlyExpenses: number; // avg monthly expenses over last 3 months
}

export interface RiskScoreResult {
  score: number; // 0-100
  level: RiskLevel;
  runwayMonths: number;
  coverageGap: number;
  isCoverageAdequate: boolean;
  breakdown: {
    runway: number;
    coverage: number;
    diversification: number;
    debtRatio: number;
  };
}

// --- Calculation 1: Runway Months ---

export function calculateRunwayMonths(liquidAssets: number, monthlyBurn: number): number {
  if (monthlyBurn <= 0) return Infinity;
  return liquidAssets / monthlyBurn;
}

export function getLiquidAssets(accounts: Account[]): number {
  return accounts
    .filter((a) => a.type === 'bank' || a.type === 'cash')
    .filter((a) => a.is_active)
    .reduce((sum, a) => sum + a.balance, 0);
}

// --- Calculation 2: Insurance Coverage Adequacy ---

export function getTotalCoverage(policies: InsurancePolicy[]): number {
  return policies.reduce((sum, p) => sum + (p.coverage_limit ?? 0), 0);
}

export function calculateCoverageGap(netWorth: number, totalCoverage: number): number {
  const recommended = netWorth * 0.5;
  return recommended - totalCoverage;
}

// --- Calculation 3: Diversification Score ---

export function calculateDiversificationScore(holdings: InvestmentHolding[]): number {
  if (holdings.length === 0) return 20; // full score if no investments

  const sectorCounts: Record<string, number> = {};
  for (const h of holdings) {
    sectorCounts[h.asset_type] = (sectorCounts[h.asset_type] || 0) + 1;
  }

  const uniqueSectors = Object.keys(sectorCounts).length;
  const maxConcentration = Math.max(...Object.values(sectorCounts));
  const concentrationRatio = maxConcentration / holdings.length;

  // More sectors = better, lower concentration = better
  const sectorBonus = Math.min(uniqueSectors / 5, 1) * 10;
  const concentrationPenalty = concentrationRatio * 10;

  return Math.max(0, Math.min(20, sectorBonus + (10 - concentrationPenalty)));
}

// --- Calculation 4: Debt Ratio Score ---

export function calculateDebtRatioScore(totalLiabilities: number, totalAssets: number): number {
  if (totalAssets <= 0) return 0;
  const ratio = totalLiabilities / totalAssets;
  // 0 debt = full 10 points, 100% debt = 0 points
  return Math.max(0, Math.min(10, (1 - ratio) * 10));
}

// --- Risk Level Classification ---

export function classifyRiskLevel(score: number): RiskLevel {
  if (score <= 25) return 'critical';
  if (score <= 50) return 'warning';
  if (score <= 75) return 'moderate';
  return 'healthy';
}

// --- Aggregate helpers ---

export function getTotalAssets(accounts: Account[]): number {
  return accounts
    .filter((a) => a.is_active)
    .filter((a) => ['bank', 'investment', 'cash'].includes(a.type))
    .reduce((sum, a) => sum + a.balance, 0);
}

export function getInvestmentHoldingsValue(holdings: InvestmentHolding[]): number {
  return holdings.reduce((sum, h) => {
    const units = Number(h.shares) || 0;
    const unitValue = Number(h.current_price ?? h.avg_cost_basis ?? 0) || 0;
    return sum + units * unitValue;
  }, 0);
}

export function getTotalLiabilities(accounts: Account[]): number {
  return accounts
    .filter((a) => a.is_active)
    .filter((a) => ['credit', 'loan'].includes(a.type))
    .reduce((sum, a) => sum + Math.max(0, -a.balance), 0);
}

// --- Main Risk Score Calculation ---

export function calculateRiskScore(input: RiskEngineInput): RiskScoreResult {
  const { accounts, insurancePolicies, investmentHoldings, monthlyExpenses } = input;

  const liquidAssets = getLiquidAssets(accounts);
  const totalAssets = getTotalAssets(accounts) + getInvestmentHoldingsValue(investmentHoldings);
  const totalLiabilities = getTotalLiabilities(accounts);
  const netWorth = totalAssets - totalLiabilities;

  // Component 1: Runway (40% weight)
  const runwayMonths = calculateRunwayMonths(liquidAssets, monthlyExpenses);
  const runwayScore = Math.min(runwayMonths / 6, 1) * 40;

  // Component 2: Coverage (30% weight)
  const totalCoverage = getTotalCoverage(insurancePolicies);
  const coverageGap = calculateCoverageGap(netWorth, totalCoverage);
  const isCoverageAdequate = coverageGap <= 0;
  const recommendedCoverage = netWorth * 0.5;
  const coverageScore =
    recommendedCoverage > 0 ? Math.min(totalCoverage / recommendedCoverage, 1) * 30 : 0;

  // Component 3: Diversification (20% weight)
  const diversificationScore = calculateDiversificationScore(investmentHoldings);

  // Component 4: Debt ratio (10% weight)
  const debtRatioScore = calculateDebtRatioScore(totalLiabilities, totalAssets);

  const score = Math.round(
    Math.max(0, Math.min(100, runwayScore + coverageScore + diversificationScore + debtRatioScore))
  );

  return {
    score,
    level: classifyRiskLevel(score),
    runwayMonths,
    coverageGap,
    isCoverageAdequate,
    breakdown: {
      runway: Math.round(runwayScore),
      coverage: Math.round(coverageScore),
      diversification: Math.round(diversificationScore),
      debtRatio: Math.round(debtRatioScore),
    },
  };
}
