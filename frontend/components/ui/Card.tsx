import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-tejstitch-beige bg-white shadow-fashion text-tejstitch-charcoal',
        className
      )}
      {...props}
    />
  );
}
