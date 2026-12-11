'use client';
import React, { useState } from 'react';
import Image from 'next/image';

interface CryptoIconProps {
  symbol: string;
  size?: number;
  className?: string;
}

const NO_COINCAP_BADGES: Record<string, string> = {
  POPCAT: 'bg-gold/15 border-gold/40 text-gold',
  BOME: 'bg-teal/15 border-teal/40 text-teal',
};

export const CryptoIcon = ({
  symbol,
  size = 24,
  className = '',
}: CryptoIconProps) => {
  const [hasError, setHasError] = useState(false);

  const clean = (symbol || '')
    .trim()
    .toUpperCase()
    .replace('USDT', '')
    .replace('USD', '');

  const skipCdn = Boolean(NO_COINCAP_BADGES[clean]);
  const iconUrl = `https://assets.coincap.io/assets/icons/${clean.toLowerCase()}@2x.png`;
  const fallbackLetters = clean.slice(0, 3) || '—';

  const style = {
    width: `${size}px`,
    height: `${size}px`,
    minWidth: `${size}px`,
    minHeight: `${size}px`,
  };

  const fontSize =
    size <= 20 ? 'text-[9px]' : size <= 26 ? 'text-[10px]' : 'text-[12px]';

  if (hasError || skipCdn || !clean) {
    const tone = NO_COINCAP_BADGES[clean] ?? 'bg-bg2 border-line text-dim';
    return (
      <div
        style={style}
        className={`rounded-full border flex items-center justify-center font-mono font-bold select-none uppercase flex-shrink-0 ${tone} ${fontSize} ${className}`}
        title={clean}
      >
        {fallbackLetters}
      </div>
    );
  }

  return (
    <div
      style={style}
      className={`rounded-full bg-bg2 border border-line/60 flex items-center justify-center overflow-hidden flex-shrink-0 select-none p-0.5 ${className}`}
      title={clean}
    >
      <Image
        src={iconUrl}
        alt={clean}
        width={size}
        height={size}
        unoptimized
        onError={() => setHasError(true)}
        className="w-full h-full object-contain rounded-full"
      />
    </div>
  );
};
