'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';

/**
 * Renders either standard public image URLs or authenticated TEJSTITCH private uploads
 * (`/api/v1/uploads/signed-url/?key=...`) by exchanging the protected key with JWT auth.
 */
export function PrivateMediaImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [resolvedUrl, setResolvedUrl] = useState<string>(() =>
    src.includes('/uploads/signed-url/') ? '' : src
  );

  useEffect(() => {
    let active = true;
    if (!src.includes('/uploads/signed-url/')) {
      setResolvedUrl(src);
      return;
    }
    try {
      const parsed = new URL(src, 'http://localhost');
      const key = parsed.searchParams.get('key');
      if (!key) return;
      apiRequest<{ url: string }>(`/uploads/signed-url/?key=${encodeURIComponent(key)}`)
        .then((res) => {
          if (active && res.url) setResolvedUrl(res.url);
        })
        .catch(() => {
          if (active) setResolvedUrl('');
        });
    } catch {
      setResolvedUrl('');
    }
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedUrl) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-tejstitch-beige/60 flex items-center justify-center text-[10px] text-stone-500 ${className}`}
      >
        Private
      </div>
    );
  }

  return <img src={resolvedUrl} alt={alt} className={className} />;
}
