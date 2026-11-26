'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading = false,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  const { t } = useI18n();
  if (!open) return null;
  const resolvedConfirm = confirmLabel || t.common.confirm;
  const resolvedCancel = cancelLabel || t.common.cancel;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <Card className="max-w-md w-full p-6 space-y-4 bg-white">
        <div className="flex items-start gap-3">
          <span className="h-10 w-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <h3 id="confirm-dialog-title" className="font-editorial text-xl font-bold text-tejstitch-charcoal">
              {title}
            </h3>
            <p className="text-sm text-stone-600 mt-1">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={loading}>
            {resolvedCancel}
          </Button>
          <Button variant="primary" size="sm" onClick={onConfirm} disabled={loading}>
            {loading ? '...' : resolvedConfirm}
          </Button>
        </div>
      </Card>
    </div>
  );
}
