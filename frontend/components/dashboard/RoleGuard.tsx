'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BackendUserRole } from '@/lib/api/auth';
import { useAuth } from '@/lib/auth/AuthContext';
import { getDashboardPathForRole } from '@/lib/auth/routes';
import { useI18n } from '@/lib/i18n';

export function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: BackendUserRole;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== allowedRole) {
      router.replace(getDashboardPathForRole(user.role));
    }
  }, [user, loading, allowedRole, router]);

  if (loading || !user || user.role !== allowedRole) {
    return (
      <div className="min-h-screen bg-tejstitch-cream flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="h-10 w-10 rounded-full border-4 border-tejstitch-rose border-t-tejstitch-wine animate-spin mx-auto" />
          <p className="text-sm font-semibold text-tejstitch-wine">{t.common.verifyingAccess}</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
