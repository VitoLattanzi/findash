'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { AssetIcon } from '@/components/common/AssetIcon';
import { CountryFlag } from '@/components/common/CountryFlag';
import { AssetType } from '@/types';

function isValidImageSrc(url: string): boolean {
  const u = url.trim();
  return /^https?:\/\//i.test(u) || u.startsWith('/') || u.startsWith('data:image/');
}

export interface AssetLogoProps {
  symbol?: string;
  name?: string;
  country?: string;
  type?: AssetType;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | number;
  className?: string;
}

export const AssetLogo = ({
  symbol = '',
  name,
  country,
  type,
  src,
  size = 'sm',
  className = '',
}: AssetLogoProps) => {
  const [failed, setFailed] = useState(false);

  const normalizedSize: 'xs' | 'sm' | 'md' | 'lg' =
    typeof size === 'number'
      ? size <= 16
        ? 'xs'
        : size <= 22
        ? 'sm'
        : size <= 28
        ? 'md'
        : 'lg'
      : size;

  if (country) {
    return <CountryFlag country={country} size={normalizedSize} className={className} />;
  }

  const dimensions = {
    xs: 'w-4 h-4 text-[9px]',
    sm: 'w-5 h-5 text-[10px]',
    md: 'w-6 h-6 text-[11px]',
    lg: 'w-8 h-8 text-[13px]',
  }[normalizedSize];

  const pxSize = { xs: 16, sm: 20, md: 24, lg: 32 }[normalizedSize];

  // Si se pasa una URL directa (`src`), la envolvemos con fallback seguro a iniciales
  if (src && isValidImageSrc(src) && !failed) {
    return (
      <span
        aria-hidden
        className={`inline-flex items-center justify-center rounded-full flex-shrink-0 select-none overflow-hidden bg-bg2 border border-line ${dimensions} ${className}`}
      >
        <Image
          src={src.trim()}
          alt={symbol || name || 'Logo'}
          width={pxSize}
          height={pxSize}
          unoptimized
          onError={() => setFailed(true)}
          className="w-full h-full object-contain rounded-full"
        />
      </span>
    );
  }

  if (src && (failed || !isValidImageSrc(src))) {
    const clean = (symbol || name || '—').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || '—';
    return (
      <span
        aria-hidden
        className={`inline-flex items-center justify-center rounded-full flex-shrink-0 bg-bg2 border border-line text-text font-mono font-semibold select-none uppercase ${dimensions} ${className}`}
      >
        {clean}
      </span>
    );
  }

  return <AssetIcon symbol={symbol} name={name} type={type} size={normalizedSize} className={className} />;
};
