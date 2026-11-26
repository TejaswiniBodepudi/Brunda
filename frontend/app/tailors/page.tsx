'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  fetchCategories,
  fetchTailors,
  ServiceCategory,
  TailorItem,
} from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TailorCard } from '@/components/marketplace/TailorCard';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function ExploreTailorsContent() {
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [availability, setAvailability] = useState(searchParams.get('availability') || '');
  const [serviceSlug, setServiceSlug] = useState(searchParams.get('service') || '');
  const [minRating, setMinRating] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [tailors, setTailors] = useState<TailorItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tlrs, cats] = await Promise.all([
        fetchTailors({
          availability: availability || undefined,
          search: search.trim() || undefined,
        }),
        fetchCategories(),
      ]);
      setTailors(tlrs);
      setCategories(cats);
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [availability, search, t.network.backendUnavailable]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTailors = useMemo(() => {
    return tailors.filter((tlr) => {
      if (city.trim()) {
        const hay = `${tlr.city} ${tlr.service_area}`.toLowerCase();
        if (!hay.includes(city.trim().toLowerCase())) return false;
      }
      if (serviceSlug) {
        const selectedCat = categories.find((c) => c.slug === serviceSlug);
        const matchesService = tlr.services.some(
          (s) =>
            s.category === selectedCat?.id ||
            s.category_name.toLowerCase().includes(serviceSlug.replace('-', ' '))
        );
        if (!matchesService) return false;
      }
      if (minRating && Number(tlr.rating_avg) < Number(minRating)) return false;
      if (maxPrice && Number(tlr.starting_price_inr) > Number(maxPrice)) return false;
      return true;
    });
  }, [tailors, city, serviceSlug, categories, minRating, maxPrice]);

  const clearAll = () => {
    setSearch('');
    setCity('');
    setAvailability('');
    setServiceSlug('');
    setMinRating('');
    setMaxPrice('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="rounded-3xl handloom-surface border border-tejstitch-gold/40 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="deepgreen">
            {locale === 'te' ? 'మహిళా టైలర్లు & స్వయం సహాయక సంఘాలు' : 'Guntur & Andhra Pradesh Artisan Network'}
          </Badge>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {t.tailorsPage.title}
          </h1>
          <p className="text-sm sm:text-base text-stone-700">{t.tailorsPage.subtitle}</p>
        </div>

        <Link href="/studios?tab=blouse" className="shrink-0">
          <Button variant="primary" size="sm">
            {locale === 'te' ? 'బ్లౌజ్ డిజైన్ స్టూడియో' : 'Open Blouse Studio'}
          </Button>
        </Link>
      </div>

      {/* Filters Bar */}
      <Card className="p-5 space-y-4 bg-white">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-tejstitch-wine">
            <SlidersHorizontal className="w-4 h-4" />
            {locale === 'te' ? 'ఫిల్టర్లు & శోధన' : 'Search & Filter Tailors'}
          </span>
          {(search || city || availability || serviceSlug || minRating || maxPrice) && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-tejstitch-burgundy hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              {t.tailorsPage.clearFilters}
            </button>
          )}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.tailorsPage.searchPlaceholder}
                aria-label={t.tailorsPage.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={`${t.tailorsPage.cityFilter} (Guntur, Brodipet)`}
              aria-label={t.tailorsPage.cityFilter}
              className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
            />

            <select
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
              aria-label={t.tailorsPage.serviceFilter}
              className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
            >
              <option value="">
                {t.tailorsPage.serviceFilter}: {t.tailorsPage.allOption}
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label={t.tailorsPage.maxPriceFilter}
              className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
            >
              <option value="">
                {t.tailorsPage.maxPriceFilter}: {t.tailorsPage.allOption}
              </option>
              <option value="400">{locale === 'te' ? '₹400 లోపు' : 'Under ₹400'}</option>
              <option value="500">{locale === 'te' ? '₹500 లోపు' : 'Under ₹500'}</option>
              <option value="1000">{locale === 'te' ? '₹1000 లోపు' : 'Under ₹1000'}</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              aria-label={t.tailorsPage.ratingFilter}
              className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
            >
              <option value="">
                {t.tailorsPage.ratingFilter}: {t.tailorsPage.allOption}
              </option>
              <option value="4.8">4.8★+</option>
              <option value="4.5">4.5★+</option>
              <option value="4.0">4.0★+</option>
            </select>

            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label={t.tailorsPage.availabilityFilter}
              className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
            >
              <option value="">
                {t.tailorsPage.availabilityFilter}: {t.tailorsPage.allOption}
              </option>
              <option value="available">{t.tailorsPage.availableOnly}</option>
              <option value="busy">{locale === 'te' ? 'బిజీగా ఉన్నారు' : 'Busy'}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard
          title={locale === 'te' ? 'టైలర్ల జాబితా లోడ్ కాలేదు' : 'Unable to load tailors'}
          message={error}
          onRetry={loadData}
          retryLabel={t.network.retry}
        />
      ) : filteredTailors.length === 0 ? (
        <EmptyStateCard
          title={t.tailorsPage.emptyTitle}
          body={t.tailorsPage.emptyBody}
          actionLabel={t.tailorsPage.clearFilters}
          onAction={clearAll}
        />
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-stone-600">
            {filteredTailors.length}{' '}
            {locale === 'te' ? 'ధృవీకరించబడిన టైలర్లు కనిపించారు' : 'verified tailors found'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTailors.map((tailor) => (
              <TailorCard key={tailor.id} tailor={tailor} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExploreTailorsPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-10">Loading tailors...</div>}>
        <ExploreTailorsContent />
      </Suspense>
    </PublicShell>
  );
}
