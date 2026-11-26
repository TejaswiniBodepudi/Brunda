'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthContext';
import { getDashboardPathForRole } from '@/lib/auth/routes';
import { useI18n } from '@/lib/i18n';

export default function DashboardRedirectPage() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(getDashboardPathForRole(user?.role));
  }, [user, loading, router]);

  return (
    <div className="min-h-screen bg-tejstitch-cream flex items-center justify-center p-6">
      <p className="text-base font-semibold text-tejstitch-wine">{t.common.openingDashboard}</p>
    </div>
  );
}
