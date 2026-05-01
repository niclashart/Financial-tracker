import { createClient } from '@/lib/supabase/server';
import { SettingsForm } from '@/components/settings/SettingsForm';
import { BrokerSettings } from '@/components/investments/BrokerSettings';
import { BillingSection } from '@/components/settings/BillingSection';
import { CategoryManager } from '@/components/categories/CategoryManager';
import { AutoCategorizeRules } from '@/components/categories/AutoCategorizeRules';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, currency, risk_profile, locale')
    .eq('id', user.id)
    .single();

  const { data: accounts } = await supabase
    .from('accounts')
    .select('id, name')
    .eq('user_id', user.id)
    .in('type', ['investment', 'broker'])
    .eq('is_active', true);

  const locale = profile?.locale ?? 'en';

  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('sort_order');

  const { data: rules } = await supabase
    .from('category_rules')
    .select('*')
    .eq('user_id', user.id)
    .order('priority');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white/[0.9]">
        {locale === 'de' ? 'Einstellungen' : 'Settings'}
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
          <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Profil' : 'Profile'}
          </h2>
          <p className="mb-5 text-xs text-white/[0.35]">
            {locale === 'de' ? 'Persönliche Informationen und Präferenzen.' : 'Personal information and preferences.'}
          </p>
          <SettingsForm
            userId={user.id}
            email={user.email ?? ''}
            locale={locale}
            defaultValues={{
              display_name: profile?.display_name ?? '',
              currency: profile?.currency ?? 'USD',
              risk_profile: profile?.risk_profile ?? 'moderate',
              locale: profile?.locale ?? 'en',
            }}
          />
        </div>

        <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
          <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Account' : 'Account'}
          </h2>
          <p className="mb-5 text-xs text-white/[0.35]">
            {locale === 'de' ? 'Account-Details und Sicherheit.' : 'Account details and security.'}
          </p>
          <dl className="space-y-4">
            <div>
              <dt className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'E-Mail' : 'Email'}
              </dt>
              <dd className="mt-1 text-sm text-white/[0.6]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'Erstellt am' : 'Created'}
              </dt>
              <dd className="mt-1 text-sm text-white/[0.6]">
                {new Date(user.created_at).toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US')}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
        <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Trading 212' : 'Trading 212'}
        </h2>
        <p className="mb-5 text-xs text-white/[0.35]">
          {locale === 'de' ? 'Verwalten Sie Ihre Trading 212 API-Einstellungen.' : 'Manage your Trading 212 API settings.'}
        </p>
        <BrokerSettings accounts={accounts ?? []} locale={locale} />
      </div>

      <BillingSection locale={locale} />

      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
        <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Kategorien' : 'Categories'}
        </h2>
        <p className="mb-5 text-xs text-white/[0.35]">
          {locale === 'de' ? 'Transaktionskategorien verwalten.' : 'Manage transaction categories.'}
        </p>
        <CategoryManager initialCategories={categories ?? []} locale={locale} />
      </div>

      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
        <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Auto-Kategorisierung' : 'Auto-Categorization'}
        </h2>
        <p className="mb-5 text-xs text-white/[0.35]">
          {locale === 'de' ? 'Händler automatisch Kategorien zuordnen.' : 'Automatically assign categories based on vendor.'}
        </p>
        <AutoCategorizeRules categories={categories ?? []} initialRules={rules ?? []} locale={locale} />
      </div>
    </div>
  );
}
