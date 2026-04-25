'use client';

import { useState } from 'react';

const COLORS = [
  'bg-[#DA5427]', 'bg-[#3b82f6]', 'bg-[#8b5cf6]', 'bg-[#f59e0b]',
  'bg-[#ef4444]', 'bg-[#6366f1]', 'bg-[#4ADE80]', 'bg-[#06b6d4]',
];

const SIZES = { sm: 24, md: 32, lg: 48 };

interface CompanyLogoProps {
  src: string | null | undefined;
  ticker: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({ src, ticker, alt, size = 'sm' }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const px = SIZES[size];
  const fontSize = size === 'lg' ? 'text-lg' : size === 'md' ? 'text-xs' : 'text-[10px]';
  const radius = size === 'lg' ? 'rounded-lg' : 'rounded-sm';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt ?? ticker}
        width={px}
        height={px}
        className={radius}
        onError={() => setFailed(true)}
      />
    );
  }

  const colorIndex = ticker.charCodeAt(0) % COLORS.length;
  return (
    <div
      className={`${COLORS[colorIndex]} flex items-center justify-center ${fontSize} font-bold text-white ${radius}`}
      style={{ width: px, height: px }}
    >
      {ticker.charAt(0).toUpperCase()}
    </div>
  );
}