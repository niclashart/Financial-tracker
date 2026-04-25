import { createClient } from '@/lib/supabase/server';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { NetWorthChart } from '@/components/dashboard/NetWorthChart';
import { InsightsPanel } from '@/components/dashboard/InsightsPanel';
import { SmartInputBar } from '@/components/transactions/SmartInputBar';
import { calculateRiskScore, getTotalAssets, getTotalLiabilities, getTotalCoverage } from '@financeos/core';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  // Fetch data in parallel
  const [accountsRes, policiesRes, transactionsRes, insightsRes, snapshotsRes] = await Promise.all([
    supabase.from('accounts').select('*').eq('user_id', user.id),
    supabase.from('insurance_policies').select('*').eq('user_id', user.id),
    supabase.from('transactions').select('*, accounts!inner(user_id)').eq('accounts.user_id', user.id).order('date', { ascending: false }).limit(100),
    supabase.from('ai_insights').select('*').eq('user_id', user.id).eq('is_dismissed', false).order('created_at', { ascending: false }).limit(10),
    supabase.from('net_worth_snapshots').select('*').eq('user_id', user.id).order('snapshot_date', { ascending: true }).limit(90),
  ]);

  const accounts = accountsRes.data ?? [];
  const policies = policiesRes.data ?? [];
  const transactions = transactionsRes.data ?? [];
  const insights = insightsRes.data ?? [];
  const snapshots = snapshotsRes.data ?? [];

  // Calculate dashboard metrics
  const totalAssets = getTotalAssets(accounts);
  const totalLiabilities = getTotalLiabilities(accounts);
  const netWorth = totalAssets - totalLiabilities;
  const totalCoverage = getTotalCoverage(policies);
  const coverageGap = netWorth * 0.5 - totalCoverage;

  // Monthly cash flow (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentTxns = transactions.filter((t) => new Date(t.date) >= thirtyDaysAgo);
  const income = recentTxns.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expenses = recentTxns.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const cashFlow = income - expenses;

  // Chart data
  const chartData = snapshots.map((s) => ({
    date: s.snapshot_date,
    netWorth: Number(s.net_worth),
  }));

  // Net worth trend
  const lastSnapshot = snapshots[snapshots.length - 1];
  const prevSnapshot = snapshots[snapshots.length - 2];
  const netWorthChange = lastSnapshot && prevSnapshot
    ? ((Number(lastSnapshot.net_worth) - Number(prevSnapshot.net_worth)) / Number(prevSnapshot.net_worth)) * 100
    : null;

  return (
    <div className="space-y-6">
      {/* Hero Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title="Total Net Worth"
          value={`$${netWorth.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          trend={netWorthChange !== null ? `${netWorthChange >= 0 ? '↑' : '↓'} ${Math.abs(netWorthChange).toFixed(1)}% this month` : undefined}
          accentColor="teal"
        />
        <MetricCard
          title="Monthly Cash Flow"
          value={`${cashFlow >= 0 ? '+' : ''}$${cashFlow.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtitle={`Income $${income.toLocaleString()} · Expenses $${expenses.toLocaleString()}`}
          accentColor="amber"
        />
        <MetricCard
          title="Insurance Coverage Gap"
          value={coverageGap > 0 ? `-$${coverageGap.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : 'Adequate'}
          subtitle={`Coverage: $${totalCoverage.toLocaleString()} · Recommended: $${(netWorth * 0.5).toLocaleString()}`}
          accentColor={coverageGap > 0 ? 'red' : 'teal'}
        />
      </div>

      {/* Chart + Insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NetWorthChart data={chartData} />
        </div>
        <InsightsPanel insights={insights} />
      </div>

      {/* Smart Input */}
      <SmartInputBar onParsed={(data) => {
        // This will be handled by client-side mutation
        console.log('Parsed:', data);
      }} />
    </div>
  );
}
