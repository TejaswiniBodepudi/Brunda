'use client';

import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Mail, MessageSquare, Smartphone } from 'lucide-react';
import {
  fetchNotificationPreferences,
  NotificationPreferencesData,
  updateNotificationPreferences,
} from '@/lib/api/dashboards';
import { useI18n } from '@/lib/i18n';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function NotificationConsentCard() {
  const { locale } = useI18n();
  const [data, setData] = useState<NotificationPreferencesData | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    fetchNotificationPreferences()
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data) {
    return null;
  }

  const toggle = async (field: 'whatsapp_opt_in' | 'email_opt_in' | 'sms_opt_in') => {
    setSaving(true);
    try {
      const next = await updateNotificationPreferences({ [field]: !data.preferences[field] });
      setData(next);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const rows: Array<{
    key: 'whatsapp_opt_in' | 'email_opt_in' | 'sms_opt_in';
    icon: React.ElementType;
    labelEn: string;
    labelTe: string;
    configured: boolean;
  }> = [
    {
      key: 'whatsapp_opt_in',
      icon: MessageSquare,
      labelEn: 'WhatsApp Order Updates (Meta Cloud API)',
      labelTe: 'వాట్సాప్ ఆర్డర్ అప్‌డేట్‌లు',
      configured: data.providers.whatsapp.configured,
    },
    {
      key: 'email_opt_in',
      icon: Mail,
      labelEn: 'Email Receipts & Quotations',
      labelTe: 'ఇమెయిల్ రసీదులు & కొటేషన్లు',
      configured: data.providers.email.configured,
    },
    {
      key: 'sms_opt_in',
      icon: Smartphone,
      labelEn: 'SMS Delivery Alerts',
      labelTe: 'ఎస్ఎంఎస్ డెలివరీ అలర్ట్‌లు',
      configured: data.providers.sms.configured,
    },
  ];

  return (
    <Card className="p-6 bg-white space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-editorial text-xl font-bold text-tejstitch-wine flex items-center gap-2">
          <Bell className="w-5 h-5" />
          {locale === 'te' ? 'నోటిఫికేషన్ సమ్మతి (Consent)' : 'Notification Consent & Channels'}
        </h2>
        {savedNotice && (
          <Badge variant="success" className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Saved
          </Badge>
        )}
      </div>

      <p className="text-xs text-stone-600">
        {locale === 'te'
          ? 'మీ అనుమతితో మాత్రమే WhatsApp / Email / SMS సందేశాలు పంపబడతాయి.'
          : 'External messages are dispatched strictly when your consent is enabled and backend provider credentials are active.'}
      </p>

      <div className="space-y-3">
        {rows.map((row) => {
          const Icon = row.icon;
          const active = data.preferences[row.key];
          return (
            <div
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-tejstitch-wine shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-tejstitch-charcoal">
                    {locale === 'te' ? row.labelTe : row.labelEn}
                  </p>
                  <p className="text-xs text-stone-500">
                    Gateway: {row.configured ? 'Configured' : 'Awaiting credentials (in-app active)'}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant={active ? 'primary' : 'outline'}
                disabled={saving}
                onClick={() => toggle(row.key)}
              >
                {active ? 'Opted In' : 'Opted Out'}
              </Button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
