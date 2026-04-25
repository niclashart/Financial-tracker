import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CSVImportClient } from './CSVImportClient';

export const dynamic = 'force-dynamic';

export default async function ImportPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white/[0.9]">
          {locale === 'de' ? 'Broker Import' : 'Broker Import'}
        </h1>
      </div>

      <div className="flex gap-4 border-b border-white/[0.06]">
        <a
          href="/investments"
          className="border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]"
        >
          {locale === 'de' ? 'Portfolio' : 'Portfolio'}
        </a>
        <a
          href="/investments/import"
          className="border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]"
        >
          {locale === 'de' ? 'Import' : 'Import'}
        </a>
      </div>

      <CSVImportClient locale={locale} />
    </div>
  );
}
