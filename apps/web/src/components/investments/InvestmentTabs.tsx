interface InvestmentTabsProps {
  active: 'portfolio' | 'dividends' | 'import';
  locale?: string;
}

export function InvestmentTabs({ active, locale = 'en' }: InvestmentTabsProps) {
  const tabs = [
    { key: 'portfolio' as const, href: '/investments', label: locale === 'de' ? 'Portfolio' : 'Portfolio' },
    { key: 'dividends' as const, href: '/investments/dividends', label: locale === 'de' ? 'Dividenden' : 'Dividends' },
    { key: 'import' as const, href: '/investments/import', label: locale === 'de' ? 'Import' : 'Import' },
  ];

  return (
    <div className="flex gap-4 border-b border-white/[0.06]">
      {tabs.map((tab) => (
        <a
          key={tab.key}
          href={tab.href}
          className={
            active === tab.key
              ? 'border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]'
              : 'border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]'
          }
        >
          {tab.label}
        </a>
      ))}
    </div>
  );
}