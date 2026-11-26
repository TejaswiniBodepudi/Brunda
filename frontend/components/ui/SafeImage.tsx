'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
}

const FALLBACK_SRC = '/images/indian/cat-tailoring-craft.jpg';

export function SafeImage({ src, alt, className, priority = false }: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_SRC);

  useEffect(() => {
    setImgSrc(src || FALLBACK_SRC);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => {
        if (imgSrc !== FALLBACK_SRC) setImgSrc(FALLBACK_SRC);
      }}
      className={cn('object-cover', className)}
    />
  );
}
