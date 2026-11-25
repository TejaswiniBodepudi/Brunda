'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserPlus,
  LogIn,
  LayoutDashboard,
  MapPin,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth/AuthContext';
import { fetchHealth, HealthResponse } from '@/lib/api/auth';
import { apiRequest } from '@/lib/api/client';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface CategoryItem {
  id: string;
  name: string;
  name_te: string;
  slug: string;
  base_starting_price_inr: string;
}

export default function HomePage() {
  const { t, locale } = useI18n();
  const { user, logout } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  useEffect(() => {
    fetchHealth()
      .then((res) => {
        setHealth(res);
        setHealthError(false);
      })
      .catch(() => setHealthError(true));

    apiRequest<{ results?: CategoryItem[] } | CategoryItem[]>('/catalog/categories/', {
      skipAuth: true,
      retries: 0,
    })
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setCategories(list);
      })
      .catch(() => setCategories([]));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-tejstitch-cream text-tejstitch-charcoal">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-tejstitch-beige bg-white/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tejstitch-wine text-white">
              <Scissors className="w-5 h-5" />
            </span>
            <div>
              <span className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-tejstitch-wine block leading-none">
                {t.brand.name}
              </span>
              <span className="text-[11px] font-medium text-stone-600 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-tejstitch-burgundy" />
                {t.brand.launchCity}
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageToggle />
            {user ? (
              <>
                <Link href="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="w-4 h-4" />
                    {t.nav.dashboard}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => logout()}>
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    <LogIn className="w-4 h-4" />
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    <UserPlus className="w-4 h-4" />
                    {t.nav.register}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero */}
        <section className="rounded-3xl bg-tejstitch-wine text-white p-6 sm:p-10 shadow-fashion-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-tejstitch-cream">
            <Sparkles className="w-4 h-4 text-tejstitch-rose" />
            <span>{t.hero.badge}</span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight max-w-3xl">
            {t.hero.title}
          </h1>

          <p className="text-base sm:text-lg text-tejstitch-cream/90 max-w-2xl leading-relaxed">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={user ? '/dashboard' : '/register'}>
              <Button className="bg-white text-tejstitch-wine hover:bg-tejstitch-cream" size="lg">
                <Scissors className="w-5 h-5" />
                {t.hero.ctaStitch}
              </Button>
            </Link>
            <Link href="/prototype">
              <Button
                variant="outline"
                size="lg"
                className="border-tejstitch-rose text-white bg-transparent hover:bg-tejstitch-burgundy"
              >
                <ShoppingBag className="w-5 h-5" />
                {t.hero.ctaShopBoutique}
              </Button>
            </Link>
          </div>
        </section>

        {/* Live Backend Connectivity & Phase 1 Status */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'సిస్టమ్ & API స్థితి' : 'Backend API & Database Status'}
              </h2>
              {health ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t.network.backendConnected}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  {healthError ? t.network.backendUnavailable : 'Checking...'}
                </span>
              )}
            </div>
            {health && (
              <dl className="grid grid-cols-2 gap-3 text-sm pt-2">
                <div className="rounded-xl bg-tejstitch-cream p-3">
                  <dt className="text-stone-500 text-xs">Launch Market</dt>
                  <dd className="font-semibold text-tejstitch-charcoal">{health.launch_market}</dd>
                </div>
                <div className="rounded-xl bg-tejstitch-cream p-3">
                  <dt className="text-stone-500 text-xs">Database Engine</dt>
                  <dd className="font-semibold text-tejstitch-charcoal uppercase">{health.database.engine}</dd>
                </div>
              </dl>
            )}
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-tejstitch-wine">
              <ShieldCheck className="w-5 h-5" />
              <h2 className="font-editorial text-xl font-bold">
                {locale === 'te' ? 'సురక్షిత పాత్రల ఆధారిత యాక్సెస్' : 'Role-Based Access Foundation'}
              </h2>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed">
              {locale === 'te'
                ? 'కస్టమర్లు, మహిళా టైలర్లు (SHG), బొటిక్‌లు, డెలివరీ పార్టనర్లు మరియు అడ్మిన్ల కోసం వేర్వేరు సురక్షిత డ్యాష్‌బోర్డ్‌లు.'
                : 'Authenticated JWT sessions with isolated dashboards for Customers, Tailors / SHG members, Boutiques, Delivery Partners, and Admins.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/login" className="text-sm font-semibold text-tejstitch-wine underline">
                {t.nav.login}
              </Link>
              <span className="text-stone-400">•</span>
              <Link href="/register" className="text-sm font-semibold text-tejstitch-wine underline">
                {t.nav.register}
              </Link>
              <span className="text-stone-400">•</span>
              <Link href="/prototype" className="text-sm font-semibold text-tejstitch-burgundy underline">
                {locale === 'te' ? 'పాత UI ప్రివ్యూ (/prototype)' : 'Interactive UI Preview (/prototype)'}
              </Link>
            </div>
          </Card>
        </section>

        {/* Live Categories from Django API */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'ప్రముఖ కుట్టు సేవలు (గుంటూరు)' : 'Popular Stitching Categories (Guntur)'}
          </h2>
          {categories.length === 0 ? (
            <Card className="p-6 text-sm text-stone-600">
              {locale === 'te'
                ? 'సేవా విభాగాలను చూడటానికి Django సర్వర్ & సీడ్ డేటాను ప్రారంభించండి.'
                : 'Start the Django API server and run seed_guntur_dev to load live service categories.'}
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <Card key={cat.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-tejstitch-charcoal text-base">
                      {locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                    </h3>
                    {cat.name_te && (
                      <p className="text-xs text-stone-500 mt-0.5">{locale === 'te' ? cat.name : cat.name_te}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-xl bg-tejstitch-beige px-3 py-1.5 text-sm font-bold text-tejstitch-wine">
                    ₹{cat.base_starting_price_inr}+
                  </span>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
