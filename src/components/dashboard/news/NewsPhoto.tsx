'use client';

import React, { useState } from 'react';
import Image from 'next/image';

interface NewsPhotoProps {
  src?: string;
  alt: string;
  aspectClass?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  onFail?: () => void;
}

export const NewsPhoto = ({
  src,
  alt,
  aspectClass = 'aspect-video',
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
  className = '',
  onFail,
}: NewsPhotoProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return null;
  }

  return (
    <div
      className={`relative overflow-hidden bg-bg2 border border-line/80 ${aspectClass} ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        priority={priority}
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        onError={() => {
          setFailedSrc(src);
          onFail?.();
        }}
      />
    </div>
  );
};
