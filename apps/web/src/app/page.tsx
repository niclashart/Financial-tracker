const metrics = [
  { label: 'Net worth tracked', value: '$248.6k', trend: '+12.4%' },
  { label: 'Monthly cash flow', value: '+$3,840', trend: '+8.1%' },
  { label: 'Portfolio yield', value: '4.7%', trend: '+0.3%' },
];

const stats = [
  { value: '10K+', label: 'Active users' },
  { value: '$2.1B', label: 'Assets tracked' },
  { value: '99.9%', label: 'Uptime' },
  { value: '4.9', label: 'User rating' },
];

const capabilities = [
  {
    title: 'Smart Capture',
    copy: 'Add transactions in plain language. Auto-categorize and keep everything consistent.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    title: 'Portfolio Context',
    copy: 'Track holdings, dividends, allocation, and market movement from the same workspace.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
  {
    title: 'Cash Flow Control',
    copy: 'See budgets, bills, subscriptions, and goals where they affect decisions.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    title: 'Decision Signals',
    copy: 'Insight panels to spot drift, upcoming pressure, and portfolio concentration.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
      </svg>
    ),
  },
];

const workflows = [
  {
    num: '01',
    title: 'Everyday finance',
    copy: 'Spending, budgets, subscriptions, and savings goals in one operating view.',
  },
  {
    num: '02',
    title: 'Investment layer',
    copy: 'Holdings, dividend income, and broker imports beside everyday cash flow.',
  },
  {
    num: '03',
    title: 'Risk awareness',
    copy: 'Insurance and recurring commitments surfaced before they become expensive surprises.',
  },
];

const timeline = [
  { time: '09:12', title: 'Broker sync completed', copy: '12 positions refreshed across two investment accounts.' },
  { time: '11:40', title: 'Budget pressure detected', copy: 'Dining is 82% used with nine days left in the month.' },
  { time: '16:05', title: 'Dividend posted', copy: 'Cash income matched to the portfolio and monthly forecast.' },
];

const footerLinks = [
  {
    heading: 'Product',
    links: ['Features', 'Pricing', 'Integrations', 'Changelog'],
  },
  {
    heading: 'Company',
    links: ['About', 'Blog', 'Careers', 'Contact'],
  },
  {
    heading: 'Legal',
    links: ['Privacy', 'Terms', 'Security'],
  },
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0a0a0a] text-white">
      {/* ── Animated background orbs ── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-float-slow absolute -right-32 -top-32 h-[600px] w-[600px] rounded-full bg-[#DA5427]/[0.07] blur-[120px]" />
        <div className="animate-float absolute -left-40 top-1/3 h-[500px] w-[500px] rounded-full bg-[#DA5427]/[0.05] blur-[100px]" />
        <div className="animate-float absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-[#4ADE80]/[0.04] blur-[80px]" />
      </div>

      {/* ── Grid background ── */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* ── Header ── */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="/" className="flex items-center gap-2.5" aria-label="FinanceOS home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DA5427] text-sm font-extrabold text-white shadow-lg shadow-[#DA5427]/20">
            F
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">FinanceOS</span>
        </a>
        <nav className="hidden items-center gap-1 text-sm font-medium text-white/[0.45] md:flex">
          <a href="#features" className="rounded-md px-3 py-2 transition hover:text-white">Features</a>
          <a href="#workflow" className="rounded-md px-3 py-2 transition hover:text-white">Workflow</a>
          <a href="/pricing" className="rounded-md px-3 py-2 transition hover:text-white">Pricing</a>
        </nav>
        <div className="flex items-center gap-3">
          <a
            href="/auth/login"
            className="hidden rounded-md px-3 py-2 text-sm font-semibold text-white/[0.55] transition hover:text-white sm:inline-flex"
          >
            Sign in
          </a>
          <a
            href="/auth/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:bg-white/90"
          >
            Start now
            <span aria-hidden="true" className="text-xs">→</span>
          </a>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative z-10 mx-auto grid min-h-[88vh] max-w-7xl items-center gap-16 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
        <div className="max-w-2xl">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/[0.5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
              Personal finance command center
            </span>
          </div>

          <h1 className="animate-fade-up delay-100 mt-8 text-[56px] font-[800] leading-[0.95] tracking-[-0.035em] text-white sm:text-[68px] lg:text-[80px]">
            Your money.
            <br />
            <span className="font-serif italic font-[400] text-[#DA5427]">One system.</span>
          </h1>

          <p className="animate-fade-up delay-200 mt-7 max-w-lg text-[17px] leading-[1.7] text-white/[0.55]">
            Bring spending, budgets, investments, dividends, subscriptions, goals, and insurance into one focused operating system for your money.
          </p>

          <div className="animate-fade-up delay-300 mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href="/auth/signup"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DA5427] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#DA5427]/25 transition hover:bg-[#f26b42] hover:shadow-[#DA5427]/35"
            >
              Create account
              <span aria-hidden="true">→</span>
            </a>
            <a
              href="/auth/login"
              className="inline-flex items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] px-6 py-3.5 text-sm font-bold text-white transition hover:border-white/[0.18] hover:bg-white/[0.06]"
            >
              Open app
            </a>
          </div>
        </div>

        {/* ── Live workspace mockup ── */}
        <div className="animate-scale-in delay-400 relative">
          <div className="absolute -inset-8 rounded-[40px] bg-[#DA5427]/[0.06] blur-[80px] animate-pulse-glow" />
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111111]/95 shadow-2xl shadow-black/60 backdrop-blur-sm">
            {/* Title bar */}
            <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#ef4444]/80" />
                <span className="h-3 w-3 rounded-full bg-[#f59e0b]/80" />
                <span className="h-3 w-3 rounded-full bg-[#4ADE80]/80" />
              </div>
              <span className="font-mono text-[11px] text-white/[0.25]">live workspace</span>
            </div>

            {/* Metrics row */}
            <div className="grid gap-3 p-4 sm:grid-cols-3">
              {metrics.map((item, i) => (
                <div
                  key={item.label}
                  className="animate-fade-up rounded-xl border border-white/[0.06] bg-white/[0.025] p-4"
                  style={{ animationDelay: `${500 + i * 100}ms` }}
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-white/[0.35]">{item.label}</p>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight">{item.value}</p>
                  <p className="mt-2 text-xs font-semibold text-[#4ADE80]">{item.trend}</p>
                </div>
              ))}
            </div>

            {/* Chart + Timeline */}
            <div className="grid gap-3 p-4 pt-0 lg:grid-cols-[1.3fr_0.7fr]">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-5">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Net worth trajectory</p>
                    <p className="text-[11px] text-white/[0.3]">90 day snapshot</p>
                  </div>
                  <span className="rounded-md bg-[#4ADE80]/10 px-2.5 py-1 text-[11px] font-bold text-[#4ADE80]">Healthy</span>
                </div>
                <div className="flex h-44 items-end gap-1.5">
                  {[36, 44, 40, 52, 58, 54, 68, 72, 66, 78, 86, 92].map((height, i) => (
                    <div key={i} className="flex flex-1 items-end">
                      <div
                        className="w-full rounded-t animate-bar-grow bg-gradient-to-t from-[#DA5427]/40 to-[#DA5427]"
                        style={{
                          height: `${height}%`,
                          animationDelay: `${700 + i * 60}ms`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {timeline.map((item, i) => (
                  <div
                    key={item.title}
                    className="animate-fade-up rounded-xl border border-white/[0.06] bg-white/[0.025] p-4"
                    style={{ animationDelay: `${900 + i * 100}ms` }}
                  >
                    <p className="font-mono text-[11px] text-[#DA5427]">{item.time}</p>
                    <p className="mt-2 text-sm font-bold">{item.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-white/[0.45]">{item.copy}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="relative z-10 border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 py-10 sm:px-8 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center justify-center px-4 py-2">
              <p className="text-3xl font-extrabold tracking-tight text-gradient-accent sm:text-4xl">{stat.value}</p>
              <p className="mt-2 text-[13px] font-medium text-white/[0.4]">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="mb-16 max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DA5427]">Capabilities</p>
          <h2 className="mt-4 font-serif text-4xl italic leading-tight tracking-tight sm:text-5xl">
            Built for clarity,<br />not complexity.
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-white/[0.5]">
            Four core capabilities that replace scattered spreadsheets, fragmented apps, and forgotten renewals.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((cap, i) => (
            <div
              key={cap.title}
              className="card-hover group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6"
              style={{ animationDelay: `${i * 75}ms` }}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/[0.6] transition group-hover:border-[#DA5427]/30 group-hover:text-[#DA5427]">
                {cap.icon}
              </div>
              <h3 className="mt-5 text-base font-bold">{cap.title}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-white/[0.45]">{cap.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Workflow ── */}
      <section id="workflow" className="relative z-10 border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DA5427]">Coverage</p>
            <h2 className="mt-4 font-serif text-4xl italic leading-tight tracking-tight sm:text-5xl">
              One financial system, not a pile of tabs.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {workflows.map((item) => (
              <div key={item.num} className="card-hover rounded-2xl border border-white/[0.06] bg-[#0a0a0a] p-6">
                <span className="font-mono text-xs text-white/[0.2]">{item.num}</span>
                <h3 className="mt-5 text-base font-bold">{item.title}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-white/[0.5]">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-gradient-to-br from-[#DA5427]/10 via-[#0a0a0a] to-[#0a0a0a] px-8 py-16 text-center sm:px-16">
          <div className="absolute left-1/2 top-0 h-[300px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DA5427]/[0.08] blur-[100px]" />
          <div className="relative">
            <h2 className="font-serif text-4xl italic tracking-tight sm:text-5xl lg:text-6xl">
              Run your money<br />from one place.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-white/[0.5]">
              Stop juggling apps. Start seeing the full picture.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <a
                href="/auth/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DA5427] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#DA5427]/25 transition hover:bg-[#f26b42]"
              >
                Get started
                <span aria-hidden="true">→</span>
              </a>
              <a
                href="/pricing"
                className="inline-flex items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] px-7 py-3.5 text-sm font-bold text-white transition hover:border-white/[0.18] hover:bg-white/[0.06]"
              >
                View pricing
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DA5427] text-sm font-extrabold text-white">
                F
              </span>
              <span className="text-base font-extrabold tracking-tight">FinanceOS</span>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/[0.35]">
              The unified operating system for personal finance. Track, analyze, and decide — all in one place.
            </p>
          </div>
          {footerLinks.map((group) => (
            <div key={group.heading}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/[0.3]">{group.heading}</p>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link}>
                    <a
                      href={link === 'Pricing' ? '/pricing' : '#'}
                      className="text-[14px] text-white/[0.45] transition hover:text-white"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.04]">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
            <p className="text-[13px] text-white/[0.25]">&copy; {new Date().getFullYear()} FinanceOS</p>
            <div className="flex items-center gap-4">
              {/* Twitter / X */}
              <a href="#" className="text-white/[0.3] transition hover:text-white/[0.6]" aria-label="Twitter">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              {/* GitHub */}
              <a href="#" className="text-white/[0.3] transition hover:text-white/[0.6]" aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
