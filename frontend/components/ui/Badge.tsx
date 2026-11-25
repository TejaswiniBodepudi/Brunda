import React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'wine' | 'rose' | 'beige' | 'success' | 'neutral';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  wine: 'bg-tejstitch-wine text-white',
  rose: 'bg-tejstitch-cream/95 text-tejstitch-wine border border-tejstitch-rose shadow-sm',
  beige: 'bg-tejstitch-beige text-tejstitch-charcoal shadow-sm',
  success: 'bg-emerald-100 text-emerald-900 border border-emerald-200',
  neutral: 'bg-stone-100 text-stone-700 border border-stone-200',
};

export function Badge({
  children,
  variant = 'beige',
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold max-w-full whitespace-normal leading-snug',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
