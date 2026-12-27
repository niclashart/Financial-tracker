'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type PaidPlan = 'basic' | 'pro';

const tiers: { plan: PaidPlan; name: string; description: string; price: number; features: string[]; highlight: boolean }[] = [
  {
    plan: 'basic',
    name: 'Basic',
    description: 'Everyday money: what comes in, what goes out, what is left.',
    price: 5,
    features: [
      'Unlimited accounts and transactions',
      'Smart capture from plain text',
      'Budgets and savings goals',
      'Recurring payment detection',
      'Reports',
    ],
    highlight: false,
  },
  {
    plan: 'pro',
    name: 'Pro',
    description: 'Adds your portfolio, insurance and taxes.',
    price: 12,
    features: [
      'Everything in Basic',
      'Portfolio and dividend tracking',
      'Trading 212 sync and CSV import',
      'Insurance policy analysis',
      'Tax overview with capital gains',
      'Market news and sentiment',
    ],
    highlight: true,
  },
];

const comparisons: { feature: string; basic: boolean; pro: boolean }[] = [
  { feature: 'Accounts and transactions', basic: true, pro: true },
  { feature: 'Smart capture', basic: true, pro: true },
  { feature: 'Budgets and goals', basic: true, pro: true },
  { feature: 'Recurring payments', basic: true, pro: true },
  { feature: 'Reports', basic: true, pro: true },
  { feature: 'Investments and dividends', basic: false, pro: true },
  { feature: 'Broker sync and CSV import', basic: false, pro: true },
  { feature: 'Insurance policy analysis', basic: false, pro: true },
  { feature: 'Tax overview', basic: false, pro: true },
];

const faqs = [
  {
    q: 'Can I try it before paying?',
    a: 'Yes. Every new account gets full Pro access for 7 days. You do not need to enter a card.',
  },
  {
    q: 'What happens when my trial ends?',
    a: 'You need a plan to keep using FinanceOS. Your data stays saved and is there again once you subscribe.',
  },
  {
    q: 'Can I switch plans or cancel?',
    a: 'Yes, under Settings, Billing. If you cancel, you keep access until the end of the period you have paid for.',
  },
  {
    q: 'What happens if a payment fails?',
    a: 'You keep access for 7 days so you can update your payment method.',
  },
];

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function DashIcon() {
  return <span className="text-white/[0.15]">—</span>;
}

export default function PricingPage() {
  const [loadingPlan, setLoadingPlan] = useState<PaidPlan | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('checkout') === 'canceled') {
      setNotice('Checkout was canceled. You have not been charged.');
    }
    // Signed-out visitors get a 401 here and keep seeing the general text.
    fetch('/api/subscription')
      .then((res) => (res.ok ? res.json() : null))
      .then((sub) => {
        if (sub?.trial_active) setTrialDaysLeft(Math.ceil((Date.parse(sub.trial_ends_at) - Date.now()) / 86_400_000));
      })
      .catch(() => {});
  }, []);

  async function startCheckout(plan: PaidPlan) {
    setLoadingPlan(plan);
    setNotice(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) {
        window.location.href = '/auth/signup';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? `Checkout failed with ${res.status}`);
      window.location.href = data.url;
    } catch (error) {
      console.error(error);
      setNotice('Could not open the checkout. Try again in a moment.');
      setLoadingPlan(null);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0a0a0a] text-white">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-float-slow absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#DA5427]/[0.05] blur-[120px]" />
        <div className="animate-float absolute -left-32 top-2/3 h-[400px] w-[400px] rounded-full bg-[#DA5427]/[0.04] blur-[100px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="FinanceOS home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DA5427] text-sm font-extrabold text-white shadow-lg shadow-[#DA5427]/20">
            F
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">FinanceOS</span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium text-white/[0.45] md:flex">
          <Link href="/#features" className="rounded-md px-3 py-2 transition hover:text-white">Features</Link>
          <Link href="/#workflow" className="rounded-md px-3 py-2 transition hover:text-white">Workflow</Link>
          <Link href="/pricing" className="rounded-md px-3 py-2 text-white">Pricing</Link>
        </nav>
        <div className="flex items-center gap-3">
          <a href="/auth/login" className="hidden rounded-md px-3 py-2 text-sm font-semibold text-white/[0.55] transition hover:text-white sm:inline-flex">
            Sign in
          </a>
          <a
            href="/auth/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:bg-white/90"
          >
            Start trial
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-4xl px-5 pb-8 pt-16 text-center sm:px-8">
        <h1 className="animate-fade-up font-serif text-5xl italic tracking-tight sm:text-6xl">
          Two plans, billed monthly.
        </h1>
        <p className="animate-fade-up delay-100 mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/[0.5]">
          {trialDaysLeft === null
            ? 'New accounts start with 7 days of full Pro access. No card needed.'
            : `Your Pro trial ends in ${trialDaysLeft} ${trialDaysLeft === 1 ? 'day' : 'days'}. Pick a plan to keep access after that.`}
        </p>
        {notice && (
          <p role="status" className="mx-auto mt-8 max-w-lg rounded-xl border border-[#DA5427]/30 bg-[#DA5427]/10 px-4 py-3 text-sm text-white/[0.8]">
            {notice}
          </p>
        )}
      </section>

      {/* Pricing cards */}
      <section className="relative z-10 mx-auto grid max-w-4xl gap-5 px-5 pb-24 pt-12 sm:px-8 md:grid-cols-2">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`card-hover relative flex flex-col rounded-2xl border p-7 ${
              tier.highlight
                ? 'border-[#DA5427]/30 bg-[#DA5427]/[0.04] shadow-lg shadow-[#DA5427]/10'
                : 'border-white/[0.06] bg-white/[0.02]'
            }`}
          >
            <p className="text-lg font-bold">{tier.name}</p>
            <p className="mt-2 text-[14px] text-white/[0.45]">{tier.description}</p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-5xl font-extrabold tracking-tight">€{tier.price}</span>
              <span className="text-sm text-white/[0.35]">per month</span>
            </div>

            <ul className="mt-8 flex-1 space-y-3.5">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-[14px] text-white/[0.6]">
                  <CheckIcon />
                  {f}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => startCheckout(tier.plan)}
              disabled={loadingPlan !== null}
              className={`mt-8 inline-flex items-center justify-center rounded-xl px-5 py-3.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                tier.highlight
                  ? 'bg-[#DA5427] text-white shadow-lg shadow-[#DA5427]/25 hover:bg-[#f26b42]'
                  : 'border border-white/[0.1] bg-white/[0.03] text-white hover:border-white/[0.18] hover:bg-white/[0.06]'
              }`}
            >
              {loadingPlan === tier.plan ? 'Opening checkout...' : `Subscribe to ${tier.name}`}
            </button>
          </div>
        ))}
      </section>

      {/* Comparison table */}
      <section className="relative z-10 border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto max-w-5xl px-5 py-24 sm:px-8">
          <h2 className="text-center font-serif text-3xl italic tracking-tight sm:text-4xl">Compare plans</h2>

          <div className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[360px]">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="py-4 pr-4 text-left text-[13px] font-medium text-white/[0.35]">Feature</th>
                  <th className="px-4 py-4 text-center text-[13px] font-bold">Basic</th>
                  <th className="px-4 py-4 text-center text-[13px] font-bold text-[#DA5427]">Pro</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((row) => (
                  <tr key={row.feature} className="border-b border-white/[0.04]">
                    <td className="py-4 pr-4 text-[14px] text-white/[0.6]">{row.feature}</td>
                    {(['basic', 'pro'] as const).map((plan) => (
                      <td key={plan} className="px-4 py-4">
                        <span className="flex justify-center">
                          {row[plan] ? <CheckIcon /> : <DashIcon />}
                          <span className="sr-only">{row[plan] ? 'Included' : 'Not included'}</span>
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 mx-auto max-w-3xl px-5 py-24 sm:px-8">
        <h2 className="text-center font-serif text-3xl italic tracking-tight sm:text-4xl">Common questions</h2>

        <div className="mt-12 space-y-0">
          {faqs.map((faq) => (
            <details key={faq.q} className="group border-b border-white/[0.06]">
              <summary className="flex cursor-pointer items-center justify-between py-5 text-[15px] font-semibold text-white/[0.8] transition hover:text-white">
                {faq.q}
                <svg
                  className="h-4 w-4 shrink-0 text-white/[0.3] transition group-open:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <p className="pb-5 text-[14px] leading-relaxed text-white/[0.45]">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-gradient-to-br from-[#DA5427]/10 via-[#0a0a0a] to-[#0a0a0a] px-8 py-16 text-center">
          <div className="absolute left-1/2 top-0 h-[250px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DA5427]/[0.08] blur-[80px]" />
          <div className="relative">
            <h2 className="font-serif text-4xl italic tracking-tight sm:text-5xl">
              Start tracking today.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[17px] text-white/[0.5]">
              7 days of full Pro access. No card needed.
            </p>
            <a
              href="/auth/signup"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#DA5427] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#DA5427]/25 transition hover:bg-[#f26b42]"
            >
              Start trial
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DA5427] text-xs font-extrabold text-white">F</span>
            <span className="text-sm font-bold tracking-tight text-white/[0.6]">FinanceOS</span>
          </Link>
          <p className="text-[13px] text-white/[0.25]">&copy; {new Date().getFullYear()} FinanceOS</p>
        </div>
      </footer>
    </main>
  );
}
