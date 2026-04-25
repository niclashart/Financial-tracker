import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Nav } from '@/components/shared/Nav';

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

  const currency = profile?.currency ?? 'USD';
  const locale = profile?.locale ?? 'en';

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Nav userEmail={user.email ?? ''} locale={locale} />
      <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 sm:pb-6">
        {children}
      </main>
    </div>
  );
}
