import type { SubscriptionCheck } from '@/lib/access';

const DAY_MS = 24 * 60 * 60 * 1000;

interface TrialBannerProps {
  subscription: SubscriptionCheck;
  locale: string;
}

function bannerContent({ status, trialActive, trialEndsAt, accessEndsAt, hasAccess }: SubscriptionCheck, locale: string) {
  const de = locale === 'de';
  const formatDate = (date: string) => new Date(date).toLocaleDateString(de ? 'de-DE' : 'en-US');

  if (status === 'active') return null;

  if (trialActive && trialEndsAt) {
    const days = Math.max(1, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / DAY_MS));
    return {
      text: de
        ? `Deine Testphase endet in ${days} ${days === 1 ? 'Tag' : 'Tagen'}. Wähle einen Plan, um den Zugang zu behalten.`
        : `Your trial ends in ${days} ${days === 1 ? 'day' : 'days'}. Choose a plan to keep access.`,
      action: de ? 'Plan wählen' : 'Choose a plan',
      href: '/pricing',
    };
  }

  if (status === 'past_due' && hasAccess && accessEndsAt) {
    return {
      text: de
        ? `Deine letzte Zahlung ist fehlgeschlagen. Aktualisiere deine Zahlungsmethode bis zum ${formatDate(accessEndsAt)}, um den Zugang zu behalten.`
        : `Your last payment failed. Update your payment method by ${formatDate(accessEndsAt)} to keep access.`,
      action: de ? 'Zahlung aktualisieren' : 'Update payment',
      href: '/settings',
    };
  }

  if (status === 'canceled' && hasAccess && accessEndsAt) {
    return {
      text: de
        ? `Dein Abo ist gekündigt. Du hast noch bis zum ${formatDate(accessEndsAt)} Zugang.`
        : `Your subscription is canceled. You have access until ${formatDate(accessEndsAt)}.`,
      action: de ? 'Plan wählen' : 'Choose a plan',
      href: '/pricing',
    };
  }

  if (status === 'past_due') {
    return {
      text: de
        ? 'Dein Zugang ist pausiert, weil eine Zahlung offen ist. Deine Daten bleiben gespeichert.'
        : 'Your access is paused because a payment is outstanding. Your data is still saved.',
      action: de ? 'Zahlung aktualisieren' : 'Update payment',
      href: '/settings',
    };
  }

  return {
    text: de
      ? 'Du hast gerade keinen aktiven Plan. Deine Daten bleiben gespeichert.'
      : 'You have no active plan right now. Your data is still saved.',
    action: de ? 'Plan wählen' : 'Choose a plan',
    href: '/pricing',
  };
}

export function TrialBanner({ subscription, locale }: TrialBannerProps) {
  const content = bannerContent(subscription, locale);
  if (!content) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DA5427]/30 bg-[#DA5427]/10 px-4 py-3">
      <p className="text-sm text-white/[0.8]">{content.text}</p>
      <a
        href={content.href}
        className="rounded-lg bg-[#DA5427] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#c44a22]"
      >
        {content.action}
      </a>
    </div>
  );
}
