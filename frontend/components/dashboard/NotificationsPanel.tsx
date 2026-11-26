'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Info } from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
} from '@/lib/api/dashboards';
import { useI18n, formatDateLocalized } from '@/lib/i18n';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

export function NotificationsPanel({ onCountChange }: { onCountChange?: (unread: number) => void }) {
  const { locale, t } = useI18n();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchNotifications();
      setItems(list);
      onCountChange?.(list.filter((n) => !n.is_read).length);
    } catch {
      setError(t.notifications.errorMsg);
    } finally {
      setLoading(false);
    }
  }, [onCountChange, t.notifications.errorMsg]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setItems((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, is_read: true } : n));
      onCountChange?.(next.filter((n) => !n.is_read).length);
      return next;
    });
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    onCountChange?.(0);
  };

  if (loading) return <LoadingSkeletonGrid count={2} />;
  if (error) return <ErrorStateCard title={t.notifications.errorTitle} message={error} onRetry={load} retryLabel={t.network.retry} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-tejstitch-wine" />
          <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.dashboards.notifications}</h2>
        </div>
        {items.some((n) => !n.is_read) && (
          <Button variant="outline" size="sm" onClick={handleReadAll}>
            <CheckCheck className="w-4 h-4" />
            {t.notifications.markAllRead}
          </Button>
        )}
      </div>

      <Card className="p-3.5 bg-tejstitch-cream border-tejstitch-rose/60 flex items-start gap-2.5 text-xs text-stone-700">
        <Info className="w-4 h-4 text-tejstitch-wine shrink-0 mt-0.5" />
        <span>{t.notifications.infoNote}</span>
      </Card>

      {items.length === 0 ? (
        <EmptyStateCard
          title={t.notifications.emptyTitle}
          body={t.notifications.emptyBody}
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.is_read ? 'bg-white' : 'bg-white border-2 border-tejstitch-wine/40'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && <Badge variant="wine">{t.notifications.newBadge}</Badge>}
                  <span className="font-bold text-sm text-tejstitch-charcoal">
                    {locale === 'te' && n.title_te ? n.title_te : n.title_en}
                  </span>
                </div>
                <p className="text-sm text-stone-600">{locale === 'te' && n.body_te ? n.body_te : n.body_en}</p>
                <p className="text-[11px] text-stone-400">{formatDateLocalized(n.created_at, locale)}</p>
              </div>
              {!n.is_read && (
                <Button variant="outline" size="sm" onClick={() => handleMarkRead(n.id)}>
                  <Check className="w-4 h-4" />
                  {t.notifications.markRead}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
