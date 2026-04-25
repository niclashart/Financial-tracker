import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateRiskScore, getLiquidAssets } from '@financeos/core';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [accountsRes, policiesRes, holdingsRes] = await Promise.all([
    supabase.from('accounts').select('*').eq('user_id', user.id),
    supabase.from('insurance_policies').select('*').eq('user_id', user.id),
    supabase.from('investment_holdings').select('*, accounts!inner(user_id)').eq('accounts.user_id', user.id),
  ]);

  const accounts = accountsRes.data ?? [];
  const policies = policiesRes.data ?? [];
  const holdings = holdingsRes.data ?? [];

  // Calculate monthly expenses
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  const { data: recentTxns } = await supabase
    .from('transactions')
    .select('amount')
    .lt('amount', 0)
    .gte('date', threeMonthsAgo.toISOString().split('T')[0]);

  const totalExpenses = (recentTxns ?? []).reduce((s, t) => s + Math.abs(t.amount), 0);
  const monthlyExpenses = totalExpenses / 3;

  const result = calculateRiskScore({
    accounts,
    insurancePolicies: policies,
    investmentHoldings: holdings,
    monthlyExpenses,
  });

  return NextResponse.json(result);
}
