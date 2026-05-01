const cockpitMetrics = [
  { label: 'Net worth', value: '$248,640', delta: '+12.4%' },
  { label: 'Free cash flow', value: '$3,840', delta: '+8.1%' },
  { label: 'Dividend yield', value: '4.7%', delta: '+0.3%' },
];

const ledgerRows = [
  ['Broker sync', '12 positions refreshed', 'Healthy'],
  ['Dining budget', '82% used, 9 days left', 'Watch'],
  ['Insurance gap', '$120k coverage shortfall', 'Review'],
  ['Dividend income', '$428 forecast this month', 'On track'],
];

const capabilities = [
  {
    title: 'Cash flow command',
    copy: 'Transactions, budgets, subscriptions, and recurring bills stay in one decision view.',
    mark: 'CF',
  },
  {
    title: 'Portfolio context',
    copy: 'Holdings, dividends, allocation, news, and broker imports sit beside everyday spending.',
    mark: 'PX',
  },
  {
    title: 'Risk radar',
    copy: 'Insurance gaps, budget pressure, concentration, and upcoming payments surface early.',
    mark: 'RR',
  },
  {
    title: 'Plain-language capture',
    copy: 'Add messy real-world money events fast, then let categorization keep the ledger clean.',
    mark: 'AI',
  },
];

const operatingLoops = [
  { step: '01', title: 'Capture', copy: 'Log income, spending, broker data, and bills without changing tools.' },
  { step: '02', title: 'Reconcile', copy: 'Turn scattered financial activity into clean monthly operating numbers.' },
  { step: '03', title: 'Decide', copy: 'See which move matters next: save, invest, cut cost, or reduce risk.' },
];

const footerLinks = [
  { heading: 'Product', links: ['Features', 'Pricing', 'Dashboard', 'Investments'] },
  { heading: 'Areas', links: ['Budgets', 'Subscriptions', 'Insurance', 'Tax'] },
  { heading: 'Account', links: ['Sign in', 'Create account'] },
];

const bars = [38, 46, 42, 55, 61, 58, 70, 74, 69, 82, 88, 94];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080807] text-white">
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.18]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(218,84,39,0.16), transparent 34%), linear-gradient(115deg, rgba(74,222,128,0.08), transparent 24%, rgba(255,255,255,0.03) 62%, transparent)',
        }}
      />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="/" className="flex items-center gap-3" aria-label="FinanceOS home">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white text-sm font-black text-black shadow-[0_0_0_4px_rgba(255,255,255,0.04)]">
            F
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">FinanceOS</span>
        </a>
        <nav className="hidden items-center gap-1 text-sm font-semibold text-white/45 md:flex">
          <a href="#features" className="rounded-md px-3 py-2 transition hover:bg-white/5 hover:text-white">Features</a>
          <a href="#workflow" className="rounded-md px-3 py-2 transition hover:bg-white/5 hover:text-white">Workflow</a>
          <a href="/pricing" className="rounded-md px-3 py-2 transition hover:bg-white/5 hover:text-white">Pricing</a>
        </nav>
        <div className="flex items-center gap-2">
          <a href="/auth/login" className="hidden rounded-md px-3 py-2 text-sm font-bold text-white/55 transition hover:text-white sm:inline-flex">
            Sign in
          </a>
          <a href="/auth/signup" className="inline-flex items-center justify-center rounded-lg bg-[#DA5427] px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-[#DA5427]/20 transition hover:bg-[#f26b42]">
            Start now
          </a>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[86vh] max-w-7xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="max-w-2xl">
          <p className="animate-fade-up font-mono text-[11px] uppercase tracking-[0.24em] text-[#4ADE80]">
            Personal finance operating desk
          </p>
          <h1 className="animate-fade-up delay-100 mt-6 text-[48px] font-black leading-[0.94] tracking-tight text-white sm:text-[72px] lg:text-[86px]">
            FinanceOS
            <span className="mt-3 block font-serif text-[0.62em] font-normal italic text-[#f2c29e]">
              sees the whole picture.
            </span>
          </h1>
          <p className="animate-fade-up delay-200 mt-7 max-w-xl text-[17px] leading-[1.7] text-white/58">
            One calm command center for spending, investments, dividends, subscriptions, goals, insurance, and tax signals.
          </p>
          <div className="animate-fade-up delay-300 mt-9 flex flex-col gap-3 sm:flex-row">
            <a href="/auth/signup" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-white px-6 py-3 text-sm font-extrabold text-black transition hover:bg-[#f2c29e]">
              Create account
            </a>
            <a href="/auth/login" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/12 bg-white/5 px-6 py-3 text-sm font-extrabold text-white transition hover:border-white/25 hover:bg-white/9">
              Open app
            </a>
          </div>
        </div>

        <div className="animate-scale-in delay-400 relative">
          <div className="relative overflow-hidden rounded-lg border border-white/10 bg-[#10100e]/95 shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between border-b border-white/8 bg-white/[0.03] px-4 py-3">
              <div>
                <p className="text-sm font-extrabold">Money cockpit</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/32">Live monthly snapshot</p>
              </div>
              <span className="rounded-md border border-[#4ADE80]/25 bg-[#4ADE80]/10 px-2.5 py-1 text-xs font-bold text-[#4ADE80]">
                Synced
              </span>
            </div>

            <div className="grid gap-px bg-white/8 sm:grid-cols-3">
              {cockpitMetrics.map((item) => (
                <div key={item.label} className="bg-[#10100e] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">{item.label}</p>
                  <p className="mt-3 text-2xl font-black tracking-tight">{item.value}</p>
                  <p className="mt-2 text-xs font-bold text-[#4ADE80]">{item.delta}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-px bg-white/8 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="bg-[#10100e] p-5">
                <div className="mb-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold">Net worth trajectory</p>
                    <p className="mt-1 text-xs text-white/35">90 day drift against plan</p>
                  </div>
                  <p className="font-mono text-xs text-[#f2c29e]">+$27.4k</p>
                </div>
                <div className="flex h-48 items-end gap-2">
                  {bars.map((height, index) => (
                    <div key={index} className="flex flex-1 items-end">
                      <div
                        className="animate-bar-grow w-full rounded-t-sm bg-gradient-to-t from-[#DA5427]/35 via-[#DA5427] to-[#f2c29e]"
                        style={{ height: `${height}%`, animationDelay: `${500 + index * 45}ms` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#10100e] p-5">
                <p className="text-sm font-bold">Decision queue</p>
                <div className="mt-4 space-y-3">
                  {ledgerRows.map(([title, copy, status]) => (
                    <div key={title} className="rounded-lg border border-white/8 bg-white/[0.025] p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold">{title}</p>
                        <span className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em] text-[#f2c29e]">{status}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/45">{copy}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative z-10 border-y border-white/8 bg-white/[0.025]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#DA5427]">Capabilities</p>
              <h2 className="mt-4 max-w-md font-serif text-4xl italic leading-tight text-white sm:text-5xl">
                Built like a desk, not a feed.
              </h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {capabilities.map((capability) => (
                <article key={capability.title} className="card-hover rounded-lg border border-white/8 bg-[#0d0d0b] p-5">
                  <div className="grid h-10 w-10 place-items-center rounded-md border border-white/10 bg-white/5 font-mono text-xs font-bold text-[#f2c29e]">
                    {capability.mark}
                  </div>
                  <h3 className="mt-5 text-base font-extrabold">{capability.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/48">{capability.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#DA5427]">Workflow</p>
            <h2 className="mt-4 max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              One loop for everyday money and long-term wealth.
            </h2>
          </div>
          <a href="/pricing" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/12 px-5 py-3 text-sm font-bold text-white/70 transition hover:border-white/25 hover:text-white">
            View pricing
          </a>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {operatingLoops.map((item) => (
            <article key={item.step} className="rounded-lg border border-white/8 bg-white/[0.025] p-6">
              <p className="font-mono text-xs text-[#f2c29e]">{item.step}</p>
              <h3 className="mt-6 text-xl font-black">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/48">{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative z-10 border-t border-white/8 bg-[#f2c29e] text-black">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-black/50">Ready</p>
            <h2 className="mt-4 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              Run money from one clean operating view.
            </h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <a href="/auth/signup" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-black px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#27231f]">
              Get started
            </a>
            <a href="/auth/login" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-black/20 px-6 py-3 text-sm font-extrabold text-black transition hover:bg-black/8">
              Sign in
            </a>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/8 bg-[#080807]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-sm font-black text-black">F</span>
              <span className="text-base font-extrabold">FinanceOS</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/38">
              Unified personal finance tracker for cash flow, portfolios, risk, and recurring decisions.
            </p>
          </div>
          {footerLinks.map((group) => (
            <div key={group.heading}>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/28">{group.heading}</p>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link}>
                    <a
                      href={link === 'Pricing' ? '/pricing' : link === 'Sign in' ? '/auth/login' : link === 'Create account' ? '/auth/signup' : '#features'}
                      className="text-sm text-white/45 transition hover:text-white"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/6 px-5 py-5 sm:px-8">
          <p className="mx-auto max-w-7xl text-xs text-white/25">&copy; {new Date().getFullYear()} FinanceOS</p>
        </div>
      </footer>
    </main>
  );
}
