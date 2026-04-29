import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Nav } from '@/components/shared/Nav';
import { AutoBrokerSync } from '@/components/investments/AutoBrokerSync';
import { TrialBanner } from '@/components/shared/TrialBanner';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('status, trial_ends_at')
    .eq('user_id', user.id)
    .single();

  const currency = profile?.currency ?? 'USD';
  const locale = profile?.locale ?? 'en';

  return (
    <div className="relative min-h-screen bg-[#0f0f0f]">
      {/* Grid overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '4rem 4rem',
        }}
      />
      {/* Radial accent glow */}
      <div
        className="pointer-events-none fixed z-0"
        style={{
          top: -100,
          right: -100,
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(218,84,39,0.15), transparent 70%)',
        }}
      />
      <div className="relative z-10">
        <AutoBrokerSync />
        <Nav userEmail={user.email ?? ''} locale={locale} />
        <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 sm:pb-6">
          {sub && <TrialBanner trialEndsAt={sub.trial_ends_at} status={sub.status} />}
          {children}
        </main>
      </div>
    </div>
  );
}
