'use client';

import { useState, useEffect } from 'react';
import type { Plan, SubscriptionStatus } from '@/lib/access';

interface SubscriptionData {
  plan: Plan;
  status: SubscriptionStatus;
  trial_active: boolean;
  effective_plan: Plan;
  has_access: boolean;
  trial_ends_at: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
}

function describe(sub: SubscriptionData, locale: string): { label: string; detail: string | null } {
  const de = locale === 'de';
  const formatDate = (date: string) => new Date(date).toLocaleDateString(de ? 'de-DE' : 'en-US');
  const planName = sub.plan === 'pro' ? 'Pro' : 'Basic';
  const periodEnd = sub.current_period_end && formatDate(sub.current_period_end);

  if (sub.trial_active) {
    return {
      label: de ? 'Testphase' : 'Trial',
      detail: de
        ? `Voller Pro-Zugang bis zum ${formatDate(sub.trial_ends_at)}`
        : `Full Pro access until ${formatDate(sub.trial_ends_at)}`,
    };
  }
  if (sub.status === 'active') {
    if (!periodEnd) return { label: planName, detail: null };
    if (sub.cancel_at_period_end) {
      return { label: planName, detail: de ? `Endet am ${periodEnd}` : `Ends on ${periodEnd}` };
    }
    return { label: planName, detail: de ? `Verlängert sich am ${periodEnd}` : `Renews on ${periodEnd}` };
  }
  if (sub.status === 'past_due') {
    return {
      label: planName,
      detail: de
        ? 'Die letzte Zahlung ist fehlgeschlagen. Aktualisiere deine Zahlungsmethode unter „Abo verwalten“.'
        : 'The last payment failed. Update your payment method under "Manage subscription".',
    };
  }
  if (sub.status === 'canceled' && sub.has_access && periodEnd) {
    return { label: planName, detail: de ? `Gekündigt, Zugang bis zum ${periodEnd}` : `Canceled, access until ${periodEnd}` };
  }
  return {
    label: de ? 'Kein aktiver Plan' : 'No active plan',
    detail: de ? 'Deine Daten bleiben gespeichert.' : 'Your data is still saved.',
  };
}

export function BillingSection({ locale }: { locale: string }) {
  const de = locale === 'de';
  const [sub, setSub] = useState<SubscriptionData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalFailed, setPortalFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/subscription');
        if (!res.ok) throw new Error(`Loading the subscription failed with ${res.status}`);
        setSub(await res.json());
      } catch (error) {
        console.error(error);
        setLoadFailed(true);
      }
    }
    void load();
  }, []);

  async function openPortal() {
    setPortalLoading(true);
    setPortalFailed(false);
    try {
      const res = await fetch('/api/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? `Opening the portal failed with ${res.status}`);
      window.location.href = data.url;
    } catch (error) {
      console.error(error);
      setPortalFailed(true);
      setPortalLoading(false);
    }
  }

  const summary = sub && describe(sub, locale);
  const hasPaidPlan = sub?.status === 'active' || sub?.status === 'past_due';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06]">
      <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">{de ? 'Abrechnung' : 'Billing'}</h2>
      <p className="mb-5 text-xs text-white/[0.35]">
        {de ? 'Abo-Plan und Zahlungen verwalten.' : 'Manage your subscription and billing.'}
      </p>

      {loadFailed ? (
        <p role="alert" className="text-sm text-[#ef4444]">
          {de
            ? 'Dein Abo konnte nicht geladen werden. Lade die Seite neu.'
            : 'Could not load your subscription. Reload the page.'}
        </p>
      ) : sub && summary ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-md px-3 py-1 text-sm font-semibold ${
                sub.has_access && sub.effective_plan === 'pro'
                  ? 'bg-[#DA5427]/15 text-[#DA5427]'
                  : 'bg-white/[0.08] text-white/[0.7]'
              }`}
            >
              {summary.label}
            </span>
            {summary.detail && <span className="text-xs text-white/[0.5]">{summary.detail}</span>}
          </div>

          <div className="flex flex-wrap gap-3">
            {sub.stripe_customer_id && (
              <button
                type="button"
                onClick={openPortal}
                disabled={portalLoading}
                className="rounded-lg bg-white/[0.08] px-4 py-2 text-sm text-white/[0.7] transition-colors hover:bg-white/[0.14] disabled:opacity-50"
              >
                {portalLoading ? (de ? 'Wird geöffnet...' : 'Opening...') : de ? 'Abo verwalten' : 'Manage subscription'}
              </button>
            )}
            {!(hasPaidPlan && sub.plan === 'pro') && (
              <a
                href="/pricing"
                className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#c44a22]"
              >
                {hasPaidPlan ? (de ? 'Auf Pro wechseln' : 'Upgrade to Pro') : de ? 'Plan wählen' : 'Choose a plan'}
              </a>
            )}
          </div>
          {portalFailed && (
            <p role="alert" className="text-xs text-[#ef4444]">
              {de
                ? 'Die Abo-Verwaltung konnte nicht geöffnet werden. Versuche es erneut.'
                : 'Could not open subscription management. Try again.'}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center py-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/[0.1] border-t-white/[0.4]" />
        </div>
      )}
    </div>
  );
}
