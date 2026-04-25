import { createClient } from '@/lib/supabase/server';
import { SettingsForm } from '@/components/settings/SettingsForm';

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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Einstellungen</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Profil</h2>
          <p className="mb-5 text-xs text-slate-400">Persönliche Informationen und Präferenzen.</p>
          <SettingsForm
            userId={user.id}
            email={user.email ?? ''}
            defaultValues={{
              display_name: profile?.display_name ?? '',
              currency: profile?.currency ?? 'USD',
              risk_profile: profile?.risk_profile ?? 'moderate',
              locale: profile?.locale ?? 'en',
            }}
          />
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Account</h2>
          <p className="mb-5 text-xs text-slate-400">Account-Details und Sicherheit.</p>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">E-Mail</dt>
              <dd className="mt-1 text-sm text-slate-700">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">Erstellt am</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {new Date(user.created_at).toLocaleDateString('de-DE')}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
