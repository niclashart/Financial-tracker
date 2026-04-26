'use client';

import { useEffect, useMemo, useState } from 'react';

const COLORS = [
  'bg-[#DA5427]', 'bg-[#3b82f6]', 'bg-[#8b5cf6]', 'bg-[#f59e0b]',
  'bg-[#ef4444]', 'bg-[#6366f1]', 'bg-[#4ADE80]', 'bg-[#06b6d4]',
];

const SIZES = { sm: 24, md: 32, lg: 48 };

function hostFromLogoUrl(src: string): string | null {
  try {
    const url = new URL(src);
    if (url.hostname === 'logo.clearbit.com') {
      return url.pathname.replace(/^\/+/, '').split('/')[0] || null;
    }

    if (url.hostname === 'www.google.com' && url.pathname === '/s2/favicons') {
      return url.searchParams.get('domain');
    }

    if (url.hostname === 'icons.duckduckgo.com') {
      return url.pathname.replace(/^\/ip3\//, '').replace(/\.ico$/, '') || null;
    }

    return url.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function logoCandidates(src: string | null | undefined, size: number): string[] {
  const urls = new Set<string>();
  if (src) urls.add(src);

  const host = src ? hostFromLogoUrl(src) : null;
  if (host) {
    urls.add(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size * 2}`);
    urls.add(`https://icons.duckduckgo.com/ip3/${host}.ico`);
  }

  return Array.from(urls);
}

interface CompanyLogoProps {
  src: string | null | undefined;
  ticker: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({ src, ticker, alt, size = 'sm' }: CompanyLogoProps) {
  const px = SIZES[size];
  const sources = useMemo(() => logoCandidates(src, px), [src, px]);
  const [sourceIndex, setSourceIndex] = useState(0);
  const fontSize = size === 'lg' ? 'text-lg' : size === 'md' ? 'text-xs' : 'text-[10px]';
  const radius = size === 'lg' ? 'rounded-lg' : 'rounded-sm';
  const currentSrc = sources[sourceIndex];

  useEffect(() => {
    setSourceIndex(0);
  }, [src]);

  if (currentSrc) {
    return (
      <img
        src={currentSrc}
        alt={alt ?? ticker}
        width={px}
        height={px}
        className={`${radius} bg-white object-contain`}
        onError={() => setSourceIndex((index) => index + 1)}
      />
    );
  }

  const safeTicker = ticker ?? '?';
  const colorIndex = safeTicker.charCodeAt(0) % COLORS.length;
  return (
    <div
      className={`${COLORS[colorIndex]} flex items-center justify-center ${fontSize} font-bold text-white ${radius}`}
      style={{ width: px, height: px }}
    >
      {safeTicker.charAt(0).toUpperCase()}
    </div>
  );
}
