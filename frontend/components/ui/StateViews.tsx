'use client';

import React from 'react';
import { AlertCircle, RefreshCw, Inbox } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button } from './Button';
import { Card } from './Card';

export function LoadingSkeletonGrid({ count = 3 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label={t.common.loading}>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="overflow-hidden p-0">
          <div className="h-52 bg-tejstitch-beige/70 animate-pulse" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-2/3 rounded bg-tejstitch-beige animate-pulse" />
            <div className="h-4 w-full rounded bg-tejstitch-beige/60 animate-pulse" />
            <div className="h-10 w-1/2 rounded-xl bg-tejstitch-beige/70 animate-pulse" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ErrorStateCard({
  title,
  message,
  onRetry,
  retryLabel,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  const { t } = useI18n();
  return (
    <Card className="p-8 text-center space-y-4 border-tejstitch-rose bg-white">
      <div className="mx-auto h-12 w-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h3 className="font-editorial text-xl font-bold text-tejstitch-charcoal">{title}</h3>
        <p className="text-sm text-stone-600 max-w-md mx-auto">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="w-4 h-4" />
          {retryLabel || t.network.retry}
        </Button>
      )}
    </Card>
  );
}

export function EmptyStateCard({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="p-8 text-center space-y-4 bg-white">
      <div className="mx-auto h-12 w-12 rounded-full bg-tejstitch-cream text-tejstitch-wine flex items-center justify-center">
        <Inbox className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h3 className="font-editorial text-xl font-bold text-tejstitch-charcoal">{title}</h3>
        <p className="text-sm text-stone-600 max-w-md mx-auto">{body}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
