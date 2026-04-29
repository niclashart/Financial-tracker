'use client';

import { useState } from 'react';

const tiers = [
  {
    name: 'Free',
    description: 'Get started with the essentials.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      'Manual transaction entry',
      'Up to 3 accounts',
      'Basic budget tracking',
      'Monthly cash flow view',
      'Community support',
    ],
    cta: 'Start free',
    href: '/auth/signup',
    highlight: false,
  },
  {
    name: 'Pro',
    description: 'For serious personal finance management.',
    monthlyPrice: 9,
    yearlyPrice: 89,
    features: [
      'Smart capture (natural language)',
      'Unlimited accounts',
      'Investment & dividend tracking',
      'Subscription monitoring',
      'Goal planning & forecasting',
      'Decision signal panels',
      'Broker CSV import',
      'Priority support',
    ],
    cta: 'Start with Pro',
    href: '/auth/signup',
    highlight: true,
  },
  {
    name: 'Team',
    description: 'Shared finances, made simple.',
    monthlyPrice: 24,
    yearlyPrice: 239,
    features: [
      'Everything in Pro',
      'Up to 5 members',
      'Shared workspace & budgets',
      'Role-based permissions',
      'API access',
      'Custom categories & rules',
      'Dedicated support channel',
      'Early access to features',
    ],
    cta: 'Contact sales',
    href: '/auth/signup',
    highlight: false,
  },
];

const comparisons = [
  { feature: 'Accounts', free: 'Up to 3', pro: 'Unlimited', team: 'Unlimited' },
  { feature: 'Transaction entry', free: 'Manual', pro: 'Smart capture', team: 'Smart capture' },
  { feature: 'Investment tracking', free: '—', pro: true, team: true },
  { feature: 'Dividend tracking', free: '—', pro: true, team: true },
  { feature: 'Budget management', free: 'Basic', pro: 'Advanced', team: 'Advanced' },
  { feature: 'Subscription monitoring', free: '—', pro: true, team: true },
  { feature: 'Goal planning', free: '—', pro: true, team: true },
  { feature: 'Decision signals', free: '—', pro: true, team: true },
  { feature: 'Broker import', free: '—', pro: 'CSV', team: 'CSV + API' },
  { feature: 'Team members', free: '—', pro: '—', team: 'Up to 5' },
  { feature: 'API access', free: '—', pro: '—', team: true },
  { feature: 'Support', free: 'Community', pro: 'Priority', team: 'Dedicated' },
];

const faqs = [
  {
    q: 'Can I switch plans later?',
    a: 'Yes. Upgrade or downgrade at any time. When upgrading, you get immediate access. Downgrades take effect at the end of your billing period.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'All major credit cards, PayPal, and bank transfers for annual Team plans.',
  },
  {
    q: 'Is my financial data secure?',
    a: 'All data is encrypted at rest and in transit. We use bank-grade AES-256 encryption and never sell or share your data.',
  },
  {
    q: 'Can I try Pro before paying?',
    a: 'Yes — every new account gets a 14-day Pro trial. No credit card required.',
  },
  {
    q: 'What happens when my trial ends?',
    a: 'You keep your data and drop to the Free plan. No data is deleted. Upgrade whenever you want.',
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
  const [annual, setAnnual] = useState(true);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0a0a0a] text-white">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-float-slow absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#DA5427]/[0.05] blur-[120px]" />
        <div className="animate-float absolute -left-32 top-2/3 h-[400px] w-[400px] rounded-full bg-[#DA5427]/[0.04] blur-[100px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="/" className="flex items-center gap-2.5" aria-label="FinanceOS home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DA5427] text-sm font-extrabold text-white shadow-lg shadow-[#DA5427]/20">
            F
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">FinanceOS</span>
        </a>
        <nav className="hidden items-center gap-1 text-sm font-medium text-white/[0.45] md:flex">
          <a href="/#features" className="rounded-md px-3 py-2 transition hover:text-white">Features</a>
          <a href="/#workflow" className="rounded-md px-3 py-2 transition hover:text-white">Workflow</a>
          <a href="/pricing" className="rounded-md px-3 py-2 text-white">Pricing</a>
        </nav>
        <div className="flex items-center gap-3">
          <a href="/auth/login" className="hidden rounded-md px-3 py-2 text-sm font-semibold text-white/[0.55] transition hover:text-white sm:inline-flex">
            Sign in
          </a>
          <a
            href="/auth/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:bg-white/90"
          >
            Start now <span className="text-xs">→</span>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-4xl px-5 pb-8 pt-16 text-center sm:px-8">
        <p className="animate-fade-up text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DA5427]">Pricing</p>
        <h1 className="animate-fade-up delay-100 mt-5 font-serif text-5xl italic tracking-tight sm:text-6xl">
          Simple, transparent pricing.
        </h1>
        <p className="animate-fade-up delay-200 mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/[0.5]">
          Start free, upgrade when you need more. Every plan includes a 14-day Pro trial.
        </p>

        {/* Toggle */}
        <div className="animate-fade-up delay-300 mt-10 inline-flex items-center gap-4">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`text-sm font-medium transition ${!annual ? 'text-white' : 'text-white/[0.4] hover:text-white/[0.7]'}`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual((value) => !value)}
            className="relative h-7 w-12 rounded-full bg-white/[0.08] border border-white/[0.1] transition hover:border-white/[0.16]"
            role="switch"
            aria-checked={annual}
            aria-label="Use annual pricing"
          >
            <span
              className={`toggle-slider absolute left-0 top-[3px] h-[20px] w-[20px] rounded-full bg-[#DA5427] shadow-md ${
                annual ? 'translate-x-[25px]' : 'translate-x-[3px]'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`text-sm font-medium transition ${annual ? 'text-white' : 'text-white/[0.4] hover:text-white/[0.7]'}`}
          >
            Annual <span className="ml-1 rounded-md bg-[#4ADE80]/10 px-1.5 py-0.5 text-[11px] font-bold text-[#4ADE80]">Save 17%</span>
          </button>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="relative z-10 mx-auto grid max-w-6xl gap-5 px-5 pb-24 pt-12 sm:px-8 md:grid-cols-3">
        {tiers.map((tier, i) => (
          <div
            key={tier.name}
            className={`animate-fade-up card-hover relative flex flex-col rounded-2xl border p-7 ${
              tier.highlight
                ? 'border-[#DA5427]/30 bg-[#DA5427]/[0.04] shadow-lg shadow-[#DA5427]/10'
                : 'border-white/[0.06] bg-white/[0.02]'
            }`}
            style={{ animationDelay: `${300 + i * 100}ms` }}
          >
            {tier.highlight && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#DA5427] px-3 py-1 text-[11px] font-bold text-white shadow-md">
                Most popular
              </span>
            )}
            <p className="text-lg font-bold">{tier.name}</p>
            <p className="mt-2 text-[14px] text-white/[0.45]">{tier.description}</p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-5xl font-extrabold tracking-tight">
                ${annual ? tier.yearlyPrice : tier.monthlyPrice}
              </span>
              {tier.monthlyPrice > 0 && (
                <span className="text-sm text-white/[0.35]">
                  /{annual ? 'year' : 'mo'}
                </span>
              )}
            </div>
            {tier.monthlyPrice > 0 && annual && (
              <p className="mt-1 text-[13px] text-white/[0.3]">
                ${(tier.yearlyPrice / 12).toFixed(0)}/mo billed annually
              </p>
            )}

            <ul className="mt-8 flex-1 space-y-3.5">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-[14px] text-white/[0.6]">
                  <CheckIcon />
                  {f}
                </li>
              ))}
            </ul>

            <a
              href={tier.href}
              className={`mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                tier.highlight
                  ? 'bg-[#DA5427] text-white shadow-lg shadow-[#DA5427]/25 hover:bg-[#f26b42]'
                  : 'border border-white/[0.1] bg-white/[0.03] text-white hover:border-white/[0.18] hover:bg-white/[0.06]'
              }`}
            >
              {tier.cta}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        ))}
      </section>

      {/* Comparison table */}
      <section className="relative z-10 border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto max-w-5xl px-5 py-24 sm:px-8">
          <h2 className="text-center font-serif text-3xl italic tracking-tight sm:text-4xl">Compare plans</h2>

          <div className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[540px]">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="py-4 pr-4 text-left text-[13px] font-medium text-white/[0.35]">Feature</th>
                  <th className="px-4 py-4 text-center text-[13px] font-bold">Free</th>
                  <th className="px-4 py-4 text-center text-[13px] font-bold text-[#DA5427]">Pro</th>
                  <th className="px-4 py-4 text-center text-[13px] font-bold">Team</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((row) => (
                  <tr key={row.feature} className="border-b border-white/[0.04]">
                    <td className="py-4 pr-4 text-[14px] text-white/[0.6]">{row.feature}</td>
                    {(['free', 'pro', 'team'] as const).map((plan) => (
                      <td key={plan} className="px-4 py-4 text-center">
                        {row[plan] === true ? (
                          <CheckIcon />
                        ) : row[plan] === '—' ? (
                          <DashIcon />
                        ) : (
                          <span className="text-[14px] text-white/[0.5]">{row[plan]}</span>
                        )}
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
              14-day Pro trial included. No credit card required.
            </p>
            <a
              href="/auth/signup"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#DA5427] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#DA5427]/25 transition hover:bg-[#f26b42]"
            >
              Get started <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
          <a href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DA5427] text-xs font-extrabold text-white">F</span>
            <span className="text-sm font-bold tracking-tight text-white/[0.6]">FinanceOS</span>
          </a>
          <p className="text-[13px] text-white/[0.25]">&copy; {new Date().getFullYear()} FinanceOS</p>
        </div>
      </footer>
    </main>
  );
}
