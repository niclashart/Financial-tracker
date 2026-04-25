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
        <h1 className="text-xl font-bold text-slate-900">
          {locale === 'de' ? 'Broker Import' : 'Broker Import'}
        </h1>
      </div>
      <CSVImportClient locale={locale} />
    </div>
  );
}
