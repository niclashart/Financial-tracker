import { createClient } from '@/lib/supabase/server';
import { PolicyList } from '@/components/insurance/PolicyList';
import { PolicyAnalyzer } from '@/components/insurance/PolicyAnalyzer';
import { RiskScoreCard } from '@/components/insurance/RiskScoreCard';
import { calculateRiskScore, getLiquidAssets, getTotalAssets, getTotalLiabilities, getTotalCoverage } from '@financeos/core';

export default async function InsurancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const [accountsRes, policiesRes, holdingsRes] = await Promise.all([
    supabase.from('accounts').select('*').eq('user_id', user.id),
    supabase.from('insurance_policies').select('*').eq('user_id', user.id),
    supabase.from('investment_holdings').select('*, accounts!inner(user_id)').eq('accounts.user_id', user.id),
  ]);

  const accounts = accountsRes.data ?? [];
  const policies = policiesRes.data ?? [];
  const holdings = holdingsRes.data ?? [];

  // Calculate monthly expenses (last 3 months)
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  const { data: recentTxns } = await supabase
    .from('transactions')
    .select('amount, date, accounts!inner(user_id)')
    .eq('accounts.user_id', user.id)
    .lt('amount', 0)
    .gte('date', threeMonthsAgo.toISOString().split('T')[0]);

  const totalExpenses = (recentTxns ?? []).reduce((s, t) => s + Math.abs(t.amount), 0);
  const monthlyExpenses = totalExpenses / 3;

  const riskResult = calculateRiskScore({
    accounts,
    insurancePolicies: policies,
    investmentHoldings: holdings,
    monthlyExpenses,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Insurance & Risk</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <RiskScoreCard
          score={riskResult.score}
          level={riskResult.level}
          runwayMonths={riskResult.runwayMonths}
          coverageGap={riskResult.coverageGap}
          breakdown={riskResult.breakdown}
        />
        <PolicyAnalyzer />
      </div>

      <PolicyList policies={policies} />
    </div>
  );
}
