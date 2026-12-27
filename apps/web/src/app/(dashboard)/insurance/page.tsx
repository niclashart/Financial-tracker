import { createClient } from '@/lib/supabase/server';
import { PolicyList } from '@/components/insurance/PolicyList';
import { PolicyAnalyzer } from '@/components/insurance/PolicyAnalyzer';
import { RiskScoreCard } from '@/components/insurance/RiskScoreCard';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadRiskInput } from '@/lib/risk-input';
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
  let missingRates: string[] = [];
  let loadFailed = false;
  let currency = DEFAULT_CURRENCY;
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? DEFAULT_CURRENCY;
    locale = profileRes.data?.locale ?? 'en';

    const { input, missing } = await loadRiskInput(supabase, user.id, currency);
    missingRates = missing;
    policies = input.insurancePolicies;
    riskResult = calculateRiskScore(input);
  } catch (e) {
    console.error('Insurance page error:', e);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-white/[0.9]">
        {locale === 'de' ? 'Versicherungen & Risiko' : 'Insurance & Risk'}
      </h1>

      <MissingRatesNotice currencies={missingRates} locale={locale} />
      {loadFailed && (
        <p role="alert" className="text-sm text-[#ef4444]">
          {locale === 'de'
            ? 'Die Daten konnten nicht geladen werden, der Risikowert ist deshalb nicht gültig. Lade die Seite neu.'
            : 'The data could not be loaded, so the risk score is not valid. Reload the page.'}
        </p>
      )}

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
        <PolicyAnalyzer locale={locale} currency={currency} />
      </div>

      <PolicyList policies={policies} currency={currency} locale={locale} />
    </div>
  );
}
