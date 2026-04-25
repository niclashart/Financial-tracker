import { createClient } from '@/lib/supabase/server';
import { PolicyList } from '@/components/insurance/PolicyList';
import { PolicyAnalyzer } from '@/components/insurance/PolicyAnalyzer';
import { RiskScoreCard } from '@/components/insurance/RiskScoreCard';
import { calculateRiskScore, type RiskScoreResult } from '@financeos/core';

export const dynamic = 'force-dynamic';

export default async function InsurancePage() {
  let riskResult: RiskScoreResult = {
    score: 0,
    level: 'critical',
    runwayMonths: 0,
    coverageGap: 0,
    isCoverageAdequate: false,
    breakdown: { runway: 0, coverage: 0, diversification: 0, debtRatio: 0 },
  };
  let policies: any[] = [];
  let currency = 'USD';
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? 'USD';
    locale = profileRes.data?.locale ?? 'en';

    const { data: accountData } = await supabase.from('accounts').select('*').eq('user_id', user.id);
    const { data: policyData } = await supabase.from('insurance_policies').select('*').eq('user_id', user.id);

    const accounts = accountData ?? [];
    policies = policyData ?? [];

    // Get investment holdings
    const invAccountIds = accounts.filter((a: any) => a.type === 'investment').map((a: any) => a.id);
    let holdings: any[] = [];
    if (invAccountIds.length > 0) {
      const { data: holdingsData } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', invAccountIds);
      holdings = holdingsData ?? [];
    }

    // Calculate monthly expenses (last 3 months)
    let monthlyExpenses = 0;
    const accountIds = accounts.map((a: any) => a.id);
    if (accountIds.length > 0) {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const { data: recentTxns } = await supabase
        .from('transactions')
        .select('amount')
        .in('account_id', accountIds)
        .lt('amount', 0)
        .gte('date', threeMonthsAgo.toISOString().split('T')[0]);
      const totalExpenses = (recentTxns ?? []).reduce((s: number, t: any) => s + Math.abs(t.amount), 0);
      monthlyExpenses = totalExpenses / 3;
    }

    riskResult = calculateRiskScore({
      accounts,
      insurancePolicies: policies,
      investmentHoldings: holdings,
      monthlyExpenses,
    });
  } catch (e) {
    console.error('Insurance page error:', e);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        {locale === 'de' ? 'Versicherungen & Risiko' : 'Insurance & Risk'}
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <RiskScoreCard
          score={riskResult.score}
          level={riskResult.level}
          runwayMonths={riskResult.runwayMonths}
          coverageGap={riskResult.coverageGap}
          breakdown={riskResult.breakdown}
          currency={currency}
          locale={locale}
        />
        <PolicyAnalyzer locale={locale} />
      </div>

      <PolicyList policies={policies} currency={currency} locale={locale} />
    </div>
  );
}
    score: 0,
    level: 'critical',
    runwayMonths: 0,
    coverageGap: 0,
    isCoverageAdequate: false,
    breakdown: { runway: 0, coverage: 0, diversification: 0, debtRatio: 0 },
  };
  let policies: any[] = [];

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: accountData } = await supabase.from('accounts').select('*').eq('user_id', user.id);
    const { data: policyData } = await supabase.from('insurance_policies').select('*').eq('user_id', user.id);

    const accounts = accountData ?? [];
    policies = policyData ?? [];

    // Get investment holdings
    const invAccountIds = accounts.filter((a: any) => a.type === 'investment').map((a: any) => a.id);
    let holdings: any[] = [];
    if (invAccountIds.length > 0) {
      const { data: holdingsData } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', invAccountIds);
      holdings = holdingsData ?? [];
    }

    // Calculate monthly expenses (last 3 months)
    let monthlyExpenses = 0;
    const accountIds = accounts.map((a: any) => a.id);
    if (accountIds.length > 0) {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const { data: recentTxns } = await supabase
        .from('transactions')
        .select('amount')
        .in('account_id', accountIds)
        .lt('amount', 0)
        .gte('date', threeMonthsAgo.toISOString().split('T')[0]);
      const totalExpenses = (recentTxns ?? []).reduce((s: number, t: any) => s + Math.abs(t.amount), 0);
      monthlyExpenses = totalExpenses / 3;
    }

    riskResult = calculateRiskScore({
      accounts,
      insurancePolicies: policies,
      investmentHoldings: holdings,
      monthlyExpenses,
    });
  } catch (e) {
    console.error('Insurance page error:', e);
  }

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
