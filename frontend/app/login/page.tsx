'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, LogIn } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { getDashboardPathForRole } from '@/lib/auth/routes';
import { useI18n } from '@/lib/i18n';
import { ApiError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { LanguageToggle } from '@/components/ui/LanguageToggle';

type LoginFormValues = {
  identifier: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { t, locale } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);

  const loginSchema = useMemo(
    () =>
      z.object({
        identifier: z.string().min(4, t.validation.enterIdentifier),
        password: z.string().min(8, t.validation.passwordMin8),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedInUser = await login(values);
      router.push(getDashboardPathForRole(loggedInUser.role));
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(t.validation.unableToConnect);
      }
    }
  };

  return (
    <div className="min-h-screen bg-tejstitch-cream flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-tejstitch-wine hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.nav.home}
          </Link>
          <LanguageToggle />
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {t.auth.loginTitle}
            </h1>
            <p className="text-sm text-stone-600">{t.auth.loginSubtitle}</p>
          </div>

          {serverError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t.auth.identifierLabel}
              placeholder={locale === 'te' ? '+919848011223 లేదా name@example.com' : '+919848011223 or name@example.com'}
              error={errors.identifier?.message}
              {...register('identifier')}
            />
            <Input
              label={t.auth.passwordLabel}
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <LogIn className="w-4 h-4" />
              {isSubmitting ? '...' : t.auth.submitLogin}
            </Button>
          </form>

          <p className="text-center text-sm text-stone-600">
            <Link href="/register" className="font-semibold text-tejstitch-wine hover:underline">
              {t.nav.register}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
