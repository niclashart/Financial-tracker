'use client';

import { createClient } from '@/lib/supabase/client';
import { useRouter, usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { NotificationBell } from '@/components/notifications/NotificationBell';

const NAV_ITEMS: Record<string, { href: string; label: string; icon: string }[]> = {
  de: [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/transactions', label: 'Transaktionen', icon: '💳' },
    { href: '/investments', label: 'Investments', icon: '📈' },
    { href: '/reports', label: 'Berichte', icon: '📋' },
    { href: '/budgets', label: 'Budgets', icon: '📊' },
    { href: '/goals', label: 'Ziele', icon: '🎯' },
    { href: '/subscriptions', label: 'Abos', icon: '🔄' },
    { href: '/insurance', label: 'Versicherungen', icon: '🛡️' },
    { href: '/tax', label: 'Steuern', icon: '🧾' },
  ],
  en: [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/transactions', label: 'Transactions', icon: '💳' },
    { href: '/investments', label: 'Investments', icon: '📈' },
    { href: '/reports', label: 'Reports', icon: '📋' },
    { href: '/budgets', label: 'Budgets', icon: '📊' },
    { href: '/goals', label: 'Goals', icon: '🎯' },
    { href: '/subscriptions', label: 'Subs', icon: '🔄' },
    { href: '/insurance', label: 'Insurance', icon: '🛡️' },
    { href: '/tax', label: 'Tax', icon: '🧾' },
  ],
};

interface NavProps {
  userEmail: string;
  locale?: string;
}

export function Nav({ userEmail, locale = 'en' }: NavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const initials = userEmail.charAt(0).toUpperCase();
  const items = NAV_ITEMS[locale] ?? NAV_ITEMS.en;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/auth/login');
  }

  return (
    <header className="border-b border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DA5427] text-xs font-bold text-white">
              F
            </div>
            <span className="text-[15px] font-bold tracking-tight text-white">FinanceOS</span>
          </div>
          <nav className="hidden items-center gap-1 xl:flex">
            {items.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

              return item.href === '/investments' ? (
                <div className="group relative flex items-center" key={item.href}>
                  <a
                    href={item.href}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-white/[0.9]'
                        : 'text-white/[0.4] hover:text-white/[0.7]'
                    }`}
                  >
                    {item.label}
                    <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </a>
                  <div className="invisible absolute left-0 top-full z-50 mt-1 min-w-[160px] rounded-none border border-white/[0.08] bg-[#0f0f0f] py-1 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:opacity-100">
                    {(locale === 'de'
                      ? [
                          { href: '/investments', label: 'Portfolio' },
                          { href: '/investments/dividends', label: 'Dividenden' },
                          { href: '/investments/import', label: 'Import' },
                        ]
                      : [
                          { href: '/investments', label: 'Portfolio' },
                          { href: '/investments/dividends', label: 'Dividends' },
                          { href: '/investments/import', label: 'Import' },
                        ]
                    ).map((sub) => {
                      const subActive = sub.href === '/investments'
  ? pathname === '/investments'
  : (pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href)));
                      return (
                        <a
                          key={sub.href}
                          href={sub.href}
                          className={`block px-4 py-2 text-sm transition-colors ${
                            subActive
                              ? 'text-white/[0.9] bg-white/[0.04]'
                              : 'text-white/[0.5] hover:bg-white/[0.04] hover:text-white/[0.9]'
                          }`}
                        >
                          {sub.label}
                        </a>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-white/[0.9]'
                      : 'text-white/[0.4] hover:text-white/[0.7]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell locale={locale} />
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.08] text-xs font-bold text-white/[0.6] hover:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-white/[0.2]"
              aria-label={locale === 'de' ? 'Benutzermenü' : 'User menu'}
            >
              {initials}
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 min-w-[180px] rounded-none border border-white/[0.08] bg-[#0f0f0f] p-1 shadow-xl"
            >
              <div className="px-3 py-2 text-[11px] text-white/[0.35]">{userEmail}</div>

              <DropdownMenu.Separator className="my-1 h-px bg-white/[0.06]" />

              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-sm text-white/[0.6] outline-none hover:bg-white/[0.04] hover:text-white/[0.9] focus:bg-white/[0.04]"
                onSelect={() => router.push('/settings')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                {locale === 'de' ? 'Einstellungen' : 'Settings'}
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 h-px bg-white/[0.06]" />

              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-sm text-[#ef4444] outline-none hover:bg-white/[0.04] focus:bg-white/[0.04]"
                onSelect={handleLogout}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                {locale === 'de' ? 'Ausloggen' : 'Log out'}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex overflow-x-auto border-t border-white/[0.06] bg-[#0f0f0f]/80 backdrop-blur-sm xl:hidden">
        {items.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex min-w-[72px] flex-1 flex-col items-center px-1 py-2 text-[10px] font-medium ${
                isActive ? 'text-white/[0.9]' : 'text-white/[0.35]'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
