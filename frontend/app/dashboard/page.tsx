'use client';

import React from 'react';
import Link from 'next/link';
import {
  Briefcase,
  ClipboardList,
  HelpCircle,
  IndianRupee,
  LogOut,
  Scissors,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LanguageToggle } from '@/components/ui/LanguageToggle';

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
  const { t, locale } = useI18n();

  if (loading) {
    return (
      <div className="min-h-screen bg-tejstitch-cream flex items-center justify-center p-6">
        <p className="text-base font-semibold text-tejstitch-wine">Loading your TEJSTITCH workspace...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-tejstitch-cream flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center space-y-5">
          <h1 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.auth.loginTitle}</h1>
          <p className="text-sm text-stone-600">
            {locale === 'te'
              ? 'మీ డ్యాష్‌బోర్డ్ చూడటానికి దయచేసి లాగిన్ చేయండి.'
              : 'Please sign in with your TEJSTITCH account to open your dashboard.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/login">
              <Button className="w-full">{t.nav.login}</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" className="w-full">
                {t.nav.register}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const tailorTiles = [
    { icon: ClipboardList, titleTe: 'కొత్త ఆర్డర్లు', titleEn: 'New Orders' },
    { icon: Scissors, titleTe: 'నా పని', titleEn: 'My Work' },
    { icon: IndianRupee, titleTe: 'నా ఆదాయం', titleEn: 'My Earnings' },
    { icon: UserCheck, titleTe: 'నా ప్రొఫైల్', titleEn: 'My Profile' },
    { icon: HelpCircle, titleTe: 'సహాయం', titleEn: 'Help' },
  ];

  return (
    <div className="min-h-screen bg-tejstitch-cream text-tejstitch-charcoal">
      <header className="bg-white border-b border-tejstitch-beige">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="font-editorial text-xl font-bold text-tejstitch-wine">
              TEJSTITCH
            </Link>
            <p className="text-xs text-stone-600">
              {user.full_name} • {user.role.toUpperCase()} • {user.city}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <Button variant="outline" size="sm" onClick={() => logout()}>
              <LogOut className="w-4 h-4" />
              {t.nav.logout}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        <Card className="p-6 bg-tejstitch-wine text-white border-none">
          <p className="text-xs uppercase tracking-wider text-tejstitch-rose font-semibold">
            {locale === 'te' ? 'ధృవీకరించబడిన సెషన్' : 'Authenticated Workspace'}
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
            {locale === 'te' ? `నమస్కారం, ${user.full_name}` : `Welcome, ${user.full_name}`}
          </h1>
          <p className="text-sm text-tejstitch-cream/90 mt-1">
            Role: <strong>{user.role}</strong> | City: <strong>{user.city}</strong> | Phone: <strong>{user.phone}</strong>
          </p>
        </Card>

        {user.role === 'tailor' ? (
          <section className="space-y-4">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.tailorDashboard.title}</h2>
              <p className="text-sm text-stone-600">{t.tailorDashboard.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tailorTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Card
                    key={tile.titleEn}
                    className="p-6 flex items-center gap-4 border-2 border-tejstitch-beige hover:border-tejstitch-wine transition-colors"
                  >
                    <span className="h-14 w-14 rounded-2xl bg-tejstitch-wine text-white flex items-center justify-center shrink-0">
                      <Icon className="w-7 h-7" />
                    </span>
                    <div>
                      <p className="text-lg font-bold text-tejstitch-wine">{tile.titleTe}</p>
                      <p className="text-sm font-semibold text-stone-600">{tile.titleEn}</p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ) : (
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-tejstitch-wine">
              <Briefcase className="w-5 h-5" />
              <h2 className="font-editorial text-xl font-bold">
                {locale === 'te' ? 'దశ 1 ఖాతా సిద్ధంగా ఉంది' : 'Phase 1 Account Foundation Active'}
              </h2>
            </div>
            <p className="text-sm text-stone-600">
              Your JWT session is authenticated against Django REST Framework (`/api/v1/auth/me/`). Role-specific
              workflows for Customer, Tailor, Boutique, Delivery, and Admin will connect to this dashboard in Phases
              2–4.
            </p>
          </Card>
        )}
      </main>
    </div>
  );
}
