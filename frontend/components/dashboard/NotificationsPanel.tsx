'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Info } from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
} from '@/lib/api/dashboards';
import { useI18n } from '@/lib/i18n';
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
      setError('Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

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
  if (error) return <ErrorStateCard title="Notifications Error" message={error} onRetry={load} retryLabel={t.network.retry} />;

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
            {locale === 'te' ? 'అన్నీ చదివినట్లు గుర్తించు' : 'Mark All Read'}
          </Button>
        )}
      </div>

      <Card className="p-3.5 bg-tejstitch-cream border-tejstitch-rose/60 flex items-start gap-2.5 text-xs text-stone-700">
        <Info className="w-4 h-4 text-tejstitch-wine shrink-0 mt-0.5" />
        <span>
          {locale === 'te'
            ? 'ఇన్-యాప్ నోటిఫికేషన్లు సక్రియంగా ఉన్నాయి. WhatsApp / SMS సందేశాలు credentials కాన్ఫిగర్ చేసిన తర్వాత ప్రారంభమవుతాయి.'
            : 'In-app notifications are live. WhatsApp/SMS delivery activates only when Business API credentials are configured.'}
        </span>
      </Card>

      {items.length === 0 ? (
        <EmptyStateCard
          title={locale === 'te' ? 'నోటిఫికేషన్లు లేవు' : 'No notifications yet'}
          body={
            locale === 'te'
              ? 'ఆర్డర్ అప్‌డేట్లు, కొటేషన్లు మరియు ధృవీకరణ వివరాలు ఇక్కడ కనిపిస్తాయి.'
              : 'Order updates, quotations, and verification alerts will appear here.'
          }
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
                  {!n.is_read && <Badge variant="wine">{locale === 'te' ? 'కొత్తది' : 'New'}</Badge>}
                  <span className="font-bold text-sm text-tejstitch-charcoal">
                    {locale === 'te' && n.title_te ? n.title_te : n.title_en}
                  </span>
                </div>
                <p className="text-sm text-stone-600">{locale === 'te' && n.body_te ? n.body_te : n.body_en}</p>
                <p className="text-[11px] text-stone-400">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              {!n.is_read && (
                <Button variant="outline" size="sm" onClick={() => handleMarkRead(n.id)}>
                  <Check className="w-4 h-4" />
                  {locale === 'te' ? 'చదివాను' : 'Mark Read'}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
