import { createClient } from '@/lib/supabase/server';
import { RecurringCard } from '@/components/recurring/RecurringCard';
import { RecurringSummary } from '@/components/recurring/RecurringSummary';
import { DetectButton } from '@/components/recurring/DetectButton';

export const dynamic = 'force-dynamic';

export default async function SubscriptionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';

  const { data: items } = await supabase
    .from('recurring_items')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('next_due_date');

  const recurringItems = (items ?? []) as import('@financeos/core').RecurringItem[];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-white">
          {locale === 'de' ? 'Abonnements' : 'Subscriptions'}
        </h1>
        <DetectButton locale={locale} />
      </div>

      <RecurringSummary items={recurringItems} locale={locale} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {recurringItems.map((item) => (
          <RecurringCard key={item.id} item={item} locale={locale} />
        ))}
      </div>

      {recurringItems.length === 0 && (
        <div className="text-center py-12 text-white/40">
          <p>{locale === 'de' ? 'Keine Abonnements gefunden' : 'No subscriptions detected yet'}</p>
          <p className="text-sm mt-1">{locale === 'de' ? 'Klicke auf "Erkennen" um zu starten' : 'Click "Detect" to scan your transactions'}</p>
        </div>
      )}
    </div>
  );
}
