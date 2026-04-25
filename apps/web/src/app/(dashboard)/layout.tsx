import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Nav } from '@/components/shared/Nav';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login');
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Nav userEmail={user.email ?? ''} />
      <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 sm:pb-6">
        {children}
      </main>
    </div>
  );
}
