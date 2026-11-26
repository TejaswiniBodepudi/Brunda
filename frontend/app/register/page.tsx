'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { getDashboardPathForRole } from '@/lib/auth/routes';
import { useI18n } from '@/lib/i18n';
import { ApiError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { LanguageToggle } from '@/components/ui/LanguageToggle';

type RegisterFormValues = {
  full_name: string;
  phone: string;
  email?: string;
  password: string;
  role: 'customer' | 'tailor' | 'boutique' | 'delivery_agent';
  city: string;
  business_name?: string;
};

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register: registerAccount } = useAuth();
  const { t, locale } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);

  const registerSchema = useMemo(
    () =>
      z.object({
        full_name: z.string().min(2, t.validation.enterFullName),
        phone: z.string().regex(/^\+?[0-9]{10,15}$/, t.validation.validPhone),
        email: z.string().email(t.validation.invalidEmail).optional().or(z.literal('')),
        password: z.string().min(8, t.validation.passwordMin8),
        role: z.enum(['customer', 'tailor', 'boutique', 'delivery_agent']),
        city: z.string().min(2, t.validation.enterCity),
        business_name: z.string().optional(),
      }),
    [t]
  );

  const queryRole = searchParams.get('role');
  const initialRole: RegisterFormValues['role'] =
    queryRole === 'tailor' || queryRole === 'boutique' || queryRole === 'delivery_agent'
      ? queryRole
      : 'customer';

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: initialRole,
      city: 'Guntur',
    },
  });

  useEffect(() => {
    setValue('role', initialRole);
  }, [initialRole, setValue]);

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const createdUser = await registerAccount({
        ...values,
        email: values.email || undefined,
        preferred_language: locale,
      });
      router.push(getDashboardPathForRole(createdUser.role));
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
      <div className="max-w-lg w-full mx-auto space-y-5">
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
              {t.auth.registerTitle}
            </h1>
            <p className="text-sm text-stone-600">{t.auth.registerSubtitle}</p>
          </div>

          {serverError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="role" className="block text-sm font-semibold text-tejstitch-charcoal">
                {t.auth.roleLabel}
              </label>
              <select
                id="role"
                {...register('role')}
                className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-4 py-2.5 text-base text-tejstitch-charcoal focus:border-tejstitch-wine focus:outline-none"
              >
                <option value="customer">{t.auth.roles.customer}</option>
                <option value="tailor">{t.auth.roles.tailor}</option>
                <option value="boutique">{t.auth.roles.boutique}</option>
                <option value="delivery_agent">{t.auth.roles.delivery_agent}</option>
              </select>
            </div>

            <Input
              label={t.auth.fullNameLabel}
              placeholder={locale === 'te' ? 'సీతా దేవి' : 'Sita Devi'}
              error={errors.full_name?.message}
              {...register('full_name')}
            />
            <Input
              label={t.auth.phoneLabel}
              placeholder="+919848011223"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label={t.auth.emailLabel}
              type="email"
              placeholder="name@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label={t.auth.cityLabel}
              placeholder={locale === 'te' ? 'గుంటూరు' : 'Guntur'}
              error={errors.city?.message}
              {...register('city')}
            />
            {(selectedRole === 'tailor' || selectedRole === 'boutique') && (
              <Input
                label={t.auth.businessNameLabel}
                placeholder={locale === 'te' ? 'లక్ష్మి లేడీస్ టైలర్స్' : 'Lakshmi Ladies Tailors'}
                error={errors.business_name?.message}
                {...register('business_name')}
              />
            )}
            <Input
              label={t.auth.passwordLabel}
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <UserPlus className="w-4 h-4" />
              {isSubmitting ? '...' : t.auth.submitRegister}
            </Button>
          </form>

          <p className="text-center text-sm text-stone-600">
            <Link href="/login" className="font-semibold text-tejstitch-wine hover:underline">
              {t.nav.login}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={<div className="min-h-screen bg-tejstitch-cream flex items-center justify-center">{t.common.loading}</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
