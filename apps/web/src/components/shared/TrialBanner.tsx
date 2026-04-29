'use client';

import { useState, useEffect } from 'react';

interface TrialBannerProps {
  trialEndsAt: string;
  status: string;
}

export function TrialBanner({ trialEndsAt, status }: TrialBannerProps) {
  const [daysLeft, setDaysLeft] = useState<number>(0);

  useEffect(() => {
    const end = new Date(trialEndsAt);
    const now = new Date();
    const diff = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    setDaysLeft(diff);
  }, [trialEndsAt]);

  if (status === 'active') return null;
  if (status !== 'trial') return null;

  return (
    <div className="mb-4 flex items-center justify-between rounded-xl border border-[#DA5427]/30 bg-[#DA5427]/10 px-4 py-3">
      <p className="text-sm text-white/[0.8]">
        <span className="font-semibold text-[#DA5427]">{daysLeft} days left</span> in your free trial.
        Subscribe to keep access.
      </p>
      <a
        href="/pricing"
        className="rounded-lg bg-[#DA5427] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#c44a22] transition-colors"
      >
        Upgrade
      </a>
    </div>
  );
}