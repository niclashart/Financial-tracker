'use client';

import { useState, useEffect } from 'react';

interface SubscriptionData {
  plan: string;
  status: string;
  trial_active: boolean;
  effective_plan: string;
  trial_ends_at: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
}

export function BillingSection({ locale }: { locale: string }) {
  const [sub, setSub] = useState<SubscriptionData | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    fetch('/api/subscription')
      .then((r) => r.json())
      .then(setSub)
      .catch(() => {});
  }, []);

  async function openPortal() {
    setPortalLoading(true);
    try {
      const res = await fetch('/api/portal', { method: 'POST' });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
      console.error('Portal failed');
    } finally {
      setPortalLoading(false);
    }
  }

  const planLabel = sub?.effective_plan === 'pro' ? 'Pro' : sub?.plan === 'basic' ? 'Basic' : 'Trial';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
        {locale === 'de' ? 'Abrechnung' : 'Billing'}
      </h2>
      <p className="mb-5 text-xs text-white/[0.35]">
        {locale === 'de' ? 'Abo-Plan und Zahlungen verwalten.' : 'Manage your subscription and billing.'}
      </p>

      {sub ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className={`rounded-md px-3 py-1 text-sm font-semibold ${
              sub.effective_plan === 'pro'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : sub.plan === 'basic'
                  ? 'bg-white/[0.08] text-white/[0.7]'
                  : 'bg-white/[0.05] text-white/[0.5]'
            }`}>
              {planLabel}
            </span>
            {sub.status === 'trial' && sub.trial_active && (
              <span className="text-xs text-white/[0.4]">
                Trial ends {new Date(sub.trial_ends_at).toLocaleDateString()}
              </span>
            )}
          </div>

          {sub.current_period_end && sub.status === 'active' && (
            <p className="text-xs text-white/[0.4]">
              {sub.cancel_at_period_end
                ? `Cancels on ${new Date(sub.current_period_end).toLocaleDateString()}`
                : `Renews on ${new Date(sub.current_period_end).toLocaleDateString()}`}
            </p>
          )}

          <div className="flex gap-3">
            {sub.stripe_customer_id && (
              <button
                onClick={openPortal}
                disabled={portalLoading}
                className="rounded-lg bg-white/[0.08] px-4 py-2 text-sm text-white/[0.7] hover:bg-white/[0.14] disabled:opacity-50 transition-colors"
              >
                {portalLoading ? 'Loading...' : locale === 'de' ? 'Abo verwalten' : 'Manage Subscription'}
              </button>
            )}
            {sub.plan !== 'pro' && (
              <a
                href="/pricing"
                className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c44a22] transition-colors"
              >
                Upgrade to Pro
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center py-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/[0.1] border-t-white/[0.4]" />
        </div>
      )}
    </div>
  );
}
