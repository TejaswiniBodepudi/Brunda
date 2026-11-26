'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Heart, Search } from 'lucide-react';
import {
  fetchCategories,
  fetchProducts,
  ProductItem,
  ServiceCategory,
} from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function BoutiqueContent() {
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();
  const { isWishlisted } = useCart();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [fitType, setFitType] = useState<'all' | 'ready' | 'custom'>('all');
  const [ordering, setOrdering] = useState('-created_at');
  const [wishlistOnly, setWishlistOnly] = useState(searchParams.get('wishlist') === '1');

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, cats] = await Promise.all([
        fetchProducts({
          category: categoryId || undefined,
          search: search.trim() || undefined,
          ordering,
        }),
        fetchCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [categoryId, search, ordering, t.network.backendUnavailable]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const displayedProducts = useMemo(() => {
    return products.filter((p) => {
      if (fitType === 'ready' && !p.ready_to_wear) return false;
      if (fitType === 'custom' && !p.supports_custom_stitch) return false;
      if (wishlistOnly && !isWishlisted(p.id)) return false;
      return true;
    });
  }, [products, fitType, wishlistOnly, isWishlisted]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {t.boutiquePage.title}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-2xl">{t.boutiquePage.subtitle}</p>
      </div>

      {/* Filters */}
      <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-white">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.boutiquePage.searchPlaceholder}
            aria-label={t.boutiquePage.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label={t.boutiquePage.categoryFilter}
          className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
        >
          <option value="">
            {t.boutiquePage.categoryFilter}: {t.tailorsPage.allOption}
          </option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {locale === 'te' && cat.name_te ? cat.name_te : cat.name}
            </option>
          ))}
        </select>

        <select
          value={fitType}
          onChange={(e) => setFitType(e.target.value as 'all' | 'ready' | 'custom')}
          aria-label={t.boutiquePage.typeFilter}
          className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
        >
          <option value="all">
            {t.boutiquePage.typeFilter}: {t.tailorsPage.allOption}
          </option>
          <option value="ready">{t.boutiquePage.readyToWear}</option>
          <option value="custom">{t.boutiquePage.customStitchable}</option>
        </select>

        <div className="flex gap-2">
          <select
            value={ordering}
            onChange={(e) => setOrdering(e.target.value)}
            aria-label={t.boutiquePage.sortLabel}
            className="flex-1 min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 text-sm focus:border-tejstitch-wine focus:outline-none"
          >
            <option value="-created_at">{locale === 'te' ? 'ఇటీవలివి' : 'Newest'}</option>
            <option value="price_inr">{locale === 'te' ? 'ధర: తక్కువ → ఎక్కువ' : 'Price: Low to High'}</option>
            <option value="-price_inr">{locale === 'te' ? 'ధర: ఎక్కువ → తక్కువ' : 'Price: High to Low'}</option>
            <option value="-rating_avg">{locale === 'te' ? 'అత్యధిక రేటింగ్' : 'Top Rated'}</option>
          </select>

          <button
            type="button"
            onClick={() => setWishlistOnly(!wishlistOnly)}
            aria-pressed={wishlistOnly}
            aria-label="Filter saved wishlist items"
            className={`min-h-[44px] px-3 rounded-xl border flex items-center justify-center transition-colors ${
              wishlistOnly
                ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                : 'bg-tejstitch-cream text-tejstitch-wine border-tejstitch-beige'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlistOnly ? 'fill-white' : ''}`} />
          </button>
        </div>
      </Card>

      {loading ? (
        <LoadingSkeletonGrid count={4} />
      ) : error ? (
        <ErrorStateCard
          title={locale === 'te' ? 'ఉత్పత్తులు లోడ్ కాలేదు' : 'Unable to load boutique products'}
          message={error}
          onRetry={loadData}
          retryLabel={t.network.retry}
        />
      ) : displayedProducts.length === 0 ? (
        <EmptyStateCard
          title={t.boutiquePage.emptyTitle}
          body={t.boutiquePage.emptyBody}
          actionLabel={t.tailorsPage.clearFilters}
          onAction={() => {
            setSearch('');
            setCategoryId('');
            setFitType('all');
            setWishlistOnly(false);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function BoutiqueMarketplacePage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-10">Loading boutique...</div>}>
        <BoutiqueContent />
      </Suspense>
    </PublicShell>
  );
}
