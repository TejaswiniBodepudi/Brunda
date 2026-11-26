'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Palette,
  Scissors,
  Search,
  SlidersHorizontal,
  Store,
  X,
} from 'lucide-react';
import {
  BoutiqueItem,
  CatalogFacets,
  fetchBoutiques,
  fetchCatalogFacets,
  fetchCategories,
  fetchProductsPage,
  fetchSearchSuggestions,
  ProductItem,
  SearchSuggestionItem,
  ServiceCategory,
} from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { PublicShell } from '@/components/layout/PublicShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SafeImage } from '@/components/ui/SafeImage';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { ProductQuickViewModal } from '@/components/marketplace/ProductQuickViewModal';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

const REGIONAL_COLLECTIONS = [
  { key: '', en: 'All Collections', te: 'అన్నీ' },
  { key: 'Mangalagiri', en: 'Mangalagiri', te: 'మంగళగిరి' },
  { key: 'Uppada', en: 'Uppada', te: 'ఉప్పాడ' },
  { key: 'Gadwal', en: 'Gadwal', te: 'గద్వాల్' },
  { key: 'Venkatagiri', en: 'Venkatagiri', te: 'వెంకటగిరి' },
  { key: 'Kalamkari', en: 'Kalamkari', te: 'కలంకారీ' },
  { key: 'Ikat', en: 'Ikat / Pochampally', te: 'ఇక్కత్' },
  { key: 'Banarasi', en: 'Banarasi', te: 'బనారసీ' },
  { key: 'Kanchipuram', en: 'Kanchipuram', te: 'కంచి పట్టు' },
  { key: 'Chikankari', en: 'Chikankari', te: 'చికంకారీ' },
  { key: 'other', en: 'Other Regional Textiles', te: 'ఇతర ప్రాంతీయ నేత' },
];

const INR_PRICE_BANDS = [
  { id: '', labelEn: 'All Prices (₹)', labelTe: 'అన్ని ధరలు (₹)', min: '', max: '' },
  { id: 'u1500', labelEn: 'Under ₹1,500', labelTe: '₹1,500 లోపు', min: '', max: '1500' },
  { id: '1500-3000', labelEn: '₹1,500 – ₹3,000', labelTe: '₹1,500 – ₹3,000', min: '1500', max: '3000' },
  { id: '3000plus', labelEn: '₹3,000 & Above', labelTe: '₹3,000 పైగా', min: '3000', max: '' },
];

const PAGE_SIZE = 6;

function BoutiqueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();
  const md = t.marketplaceDiscovery;
  const { isWishlisted } = useCart();

  const initialFit: 'all' | 'ready' | 'custom' =
    searchParams.get('ready_to_wear') === 'true'
      ? 'ready'
      : searchParams.get('supports_custom_stitch') === 'true'
      ? 'custom'
      : 'all';

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [categorySlugParam, setCategorySlugParam] = useState(searchParams.get('category_slug') || '');
  const [tradition, setTradition] = useState(searchParams.get('tradition') || '');
  const [priceBand, setPriceBand] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [fabricFilter, setFabricFilter] = useState(searchParams.get('fabric') || '');
  const [occasionFilter, setOccasionFilter] = useState(searchParams.get('occasion') || '');
  const [sizeFilter, setSizeFilter] = useState('');
  const [boutiqueFilter, setBoutiqueFilter] = useState(searchParams.get('boutique') || '');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [fitType, setFitType] = useState<'all' | 'ready' | 'custom'>(initialFit);
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'relevance');
  const [wishlistOnly, setWishlistOnly] = useState(searchParams.get('wishlist') === '1');
  const [page, setPage] = useState(1);

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [boutiques, setBoutiques] = useState<BoutiqueItem[]>([]);
  const [facets, setFacets] = useState<CatalogFacets | null>(null);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchBoutiques(), fetchCatalogFacets()])
      .then(([cats, bts, fct]) => {
        setCategories(cats);
        setBoutiques(bts);
        setFacets(fct);
      })
      .catch(() => {
        // Handled on primary product load if backend unreachable
      });
  }, []);

  // Resolve initial category_slug once categories load
  useEffect(() => {
    if (categorySlugParam && categories.length > 0 && !categoryId) {
      const matched = categories.find((c) => c.slug === categorySlugParam);
      if (matched) {
        setCategoryId(matched.id);
        setCategorySlugParam('');
      }
    }
  }, [categorySlugParam, categories, categoryId]);

  // Debounced live search suggestions
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchSearchSuggestions(q)
        .then(setSuggestions)
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const selectedBand = INR_PRICE_BANDS.find((b) => b.id === priceBand);
      const res = await fetchProductsPage({
        category: categoryId || undefined,
        category_slug: !categoryId && categorySlugParam ? categorySlugParam : undefined,
        boutique: boutiqueFilter || undefined,
        city: cityFilter.trim() || undefined,
        regional_tradition: tradition || undefined,
        fabric: fabricFilter || undefined,
        occasion: occasionFilter || undefined,
        color: colorFilter || undefined,
        size: sizeFilter || undefined,
        in_stock: inStockOnly ? true : undefined,
        min_price: selectedBand?.min || undefined,
        max_price: selectedBand?.max || undefined,
        ready_to_wear: fitType === 'ready' ? true : undefined,
        supports_custom_stitch: fitType === 'custom' ? true : undefined,
        search: search.trim() || undefined,
        ordering,
        page,
        page_size: PAGE_SIZE,
      });
      setProducts(res.results || []);
      setTotalCount(res.count || 0);
      setHasNext(Boolean(res.next));
      setHasPrev(Boolean(res.previous));
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [
    categoryId,
    categorySlugParam,
    boutiqueFilter,
    cityFilter,
    tradition,
    fabricFilter,
    occasionFilter,
    colorFilter,
    sizeFilter,
    inStockOnly,
    priceBand,
    fitType,
    search,
    ordering,
    page,
    t.network.backendUnavailable,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Reset page to 1 when filters change
  const updateFilterAndResetPage = (setter: () => void) => {
    setter();
    setPage(1);
  };

  const displayedProducts = useMemo(() => {
    return wishlistOnly ? products.filter((p) => isWishlisted(p.id)) : products;
  }, [products, wishlistOnly, isWishlisted]);

  const selectedCategory =
    categories.find((c) => c.id === categoryId || (categorySlugParam && c.slug === categorySlugParam)) ||
    null;

  const activeFilterCount = [
    categoryId || categorySlugParam,
    tradition,
    priceBand,
    colorFilter,
    fabricFilter,
    occasionFilter,
    sizeFilter,
    boutiqueFilter,
    cityFilter,
    inStockOnly ? '1' : '',
    fitType !== 'all' ? fitType : '',
    search,
    wishlistOnly ? '1' : '',
  ].filter(Boolean).length;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const clearAllFilters = () => {
    setSearch('');
    setCategoryId('');
    setCategorySlugParam('');
    setTradition('');
    setPriceBand('');
    setColorFilter('');
    setFabricFilter('');
    setOccasionFilter('');
    setSizeFilter('');
    setBoutiqueFilter('');
    setCityFilter('');
    setInStockOnly(false);
    setFitType('all');
    setWishlistOnly(false);
    setPage(1);
  };

  const renderFacetControls = (compact = false) => (
    <div className={compact ? 'space-y-3' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-tejstitch-beige'}>
      <select
        value={fabricFilter}
        onChange={(e) => updateFilterAndResetPage(() => setFabricFilter(e.target.value))}
        aria-label={locale === 'te' ? 'ఫ్యాబ్రిక్' : 'Fabric'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      >
        <option value="">{locale === 'te' ? 'ఫ్యాబ్రిక్: అన్నీ' : 'Fabric: All'}</option>
        {(facets?.fabrics || []).map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      <select
        value={colorFilter}
        onChange={(e) => updateFilterAndResetPage(() => setColorFilter(e.target.value))}
        aria-label={locale === 'te' ? 'రంగు' : 'Colour'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      >
        <option value="">{locale === 'te' ? 'రంగు: అన్నీ' : 'Colour: All'}</option>
        {(facets?.colors || []).map((c) => (
          <option key={c.name} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>

      <select
        value={sizeFilter}
        onChange={(e) => updateFilterAndResetPage(() => setSizeFilter(e.target.value))}
        aria-label={locale === 'te' ? 'సైజు' : 'Size'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      >
        <option value="">{locale === 'te' ? 'సైజు: అన్నీ' : 'Size: All'}</option>
        {(facets?.sizes || []).map((sz) => (
          <option key={sz} value={sz}>
            {sz}
          </option>
        ))}
      </select>

      <select
        value={occasionFilter}
        onChange={(e) => updateFilterAndResetPage(() => setOccasionFilter(e.target.value))}
        aria-label={locale === 'te' ? 'సందర్భం' : 'Occasion'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      >
        <option value="">{locale === 'te' ? 'సందర్భం: అన్నీ' : 'Occasion: All'}</option>
        {(facets?.occasions || []).map((occ) => (
          <option key={occ} value={occ}>
            {occ}
          </option>
        ))}
      </select>

      <select
        value={boutiqueFilter}
        onChange={(e) => updateFilterAndResetPage(() => setBoutiqueFilter(e.target.value))}
        aria-label={locale === 'te' ? 'బొటిక్' : 'Seller'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      >
        <option value="">{locale === 'te' ? 'బొటిక్: అన్నీ' : 'Boutique: All'}</option>
        {boutiques.map((b) => (
          <option key={b.id} value={b.id}>
            {locale === 'te' && b.business_name_te ? b.business_name_te : b.business_name}
          </option>
        ))}
      </select>

      <input
        type="text"
        value={cityFilter}
        onChange={(e) => updateFilterAndResetPage(() => setCityFilter(e.target.value))}
        placeholder={locale === 'te' ? 'నగరం (Guntur)' : 'Location / City'}
        aria-label={locale === 'te' ? 'నగరం' : 'Location'}
        className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
      />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Indian Boutique Header */}
      <div className="rounded-3xl handloom-surface border border-tejstitch-gold/40 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap gap-2">
            <Badge variant="gold">
              {locale === 'te' ? 'భారతీయ బొటిక్ & నేత వస్త్రాలు' : 'Indian Boutiques & Heritage Weaves'}
            </Badge>
            <Badge variant="deepgreen">
              {locale === 'te' ? 'గుంటూరు • ఆంధ్రప్రదేశ్' : 'Guntur Launch • Expandable Across India'}
            </Badge>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {t.boutiquePage.title}
          </h1>
          <p className="text-sm sm:text-base text-stone-700">{t.boutiquePage.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link href="/boutiques">
            <Button variant="outline" size="sm">
              <Store className="w-4 h-4" />
              {locale === 'te' ? 'స్థానిక బొటిక్‌లు' : 'Local Boutiques'}
            </Button>
          </Link>
          <Link href="/fabrics">
            <Button variant="secondary" size="sm" className="bg-white border-tejstitch-gold/50 text-tejstitch-wine">
              <Palette className="w-4 h-4" />
              {locale === 'te' ? 'ఫ్యాబ్రిక్ ఎక్స్‌ప్లోరర్' : 'Fabric Explorer'}
            </Button>
          </Link>
        </div>
      </div>

      {/* Visual Indian Category Navigation Strip (All 13 Categories) */}
      {categories.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-tejstitch-terracotta">
              {locale === 'te' ? 'భారతీయ దుస్తులు & కుట్టు విభాగాలు' : 'Shop & Stitch by Indian Category'}
            </h2>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => updateFilterAndResetPage(() => {
                  setCategoryId('');
                  setCategorySlugParam('');
                })}
                className="text-xs font-bold text-tejstitch-wine underline"
              >
                {locale === 'te' ? 'అన్ని విభాగాలు' : 'All Categories'}
              </button>
            )}
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => updateFilterAndResetPage(() => {
                setCategoryId('');
                setCategorySlugParam('');
              })}
              className={`min-h-[54px] px-4 rounded-2xl border text-xs font-bold shrink-0 flex items-center gap-2 transition-all ${
                !selectedCategory
                  ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                  : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
              }`}
            >
              <span>{locale === 'te' ? 'అన్నీ చూడండి' : 'All Categories'}</span>
            </button>
            {categories.map((cat) => {
              const active = selectedCategory?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    updateFilterAndResetPage(() => {
                      setCategorySlugParam('');
                      setCategoryId(active ? '' : cat.id);
                    })
                  }
                  className={`min-h-[54px] pr-3.5 pl-1.5 py-1.5 rounded-2xl border text-xs font-semibold shrink-0 flex items-center gap-2.5 transition-all ${
                    active
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                      : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  <span className="h-9 w-9 rounded-xl overflow-hidden bg-tejstitch-beige shrink-0">
                    <SafeImage src={cat.image_url} alt={cat.name} priority className="w-full h-full" />
                  </span>
                  <span className="whitespace-nowrap">{locale === 'te' && cat.name_te ? cat.name_te : cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category-Specific Editorial Banner */}
      {selectedCategory && (
        <Card className="p-4 sm:p-5 bg-[#FAF5EC] border-tejstitch-gold/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 rounded-2xl overflow-hidden border border-white shadow-sm bg-tejstitch-beige shrink-0">
              <SafeImage src={selectedCategory.image_url} alt={selectedCategory.name} className="w-full h-full" />
            </div>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' && selectedCategory.name_te ? selectedCategory.name_te : selectedCategory.name}
                </h2>
                <Badge variant="gold">
                  {md.categoryBannerStarting} ₹{selectedCategory.base_starting_price_inr}+
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-stone-700">
                {locale === 'te' && selectedCategory.description_te
                  ? selectedCategory.description_te
                  : selectedCategory.description}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link href={selectedCategory.slug === 'saree-blouse' || selectedCategory.slug === 'sarees' ? '/studios?tab=blouse' : '/studios?tab=outfit'}>
              <Button size="sm" variant="primary">
                <Scissors className="w-4 h-4" />
                {locale === 'te' ? 'డిజైన్ స్టూడియో' : 'Custom Studio'}
              </Button>
            </Link>
            <Link href={`/tailors?service=${encodeURIComponent(selectedCategory.slug)}`}>
              <Button size="sm" variant="outline">
                {locale === 'te' ? 'టైలర్లను చూడండి' : 'Browse Tailors'}
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Regional Indian Textile Collections */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-terracotta">
          {locale === 'te' ? 'ప్రాంతీయ వస్త్ర సంప్రదాయాలు' : 'Regional Indian Collections'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {REGIONAL_COLLECTIONS.map((reg) => {
            const active = tradition === reg.key;
            return (
              <button
                key={reg.key || 'all'}
                type="button"
                onClick={() => updateFilterAndResetPage(() => setTradition(reg.key))}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                    : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                }`}
              >
                {locale === 'te' ? reg.te : reg.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real Backend-Driven Search, Sort, Desktop Facets & Mobile Filter Trigger */}
      <Card className="p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((s) => !s)}
              className="hidden lg:inline-flex items-center gap-2 text-sm font-bold text-tejstitch-wine"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{locale === 'te' ? 'ఫిల్టర్లు & క్రమబద్ధీకరణ' : 'Product Filters & Sorting'}</span>
              {activeFilterCount > 0 && <Badge variant="gold">{activeFilterCount}</Badge>}
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-tejstitch-wine text-tejstitch-wine text-xs font-bold"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{md.mobileFilterBtn}</span>
              {activeFilterCount > 0 && <Badge variant="gold">{activeFilterCount}</Badge>}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-tejstitch-burgundy hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                {md.clearFiltersBtn}
              </button>
            )}
          </div>
        </div>

        {/* Primary Search (with live suggestions), Price, Type, Sort, Wishlist */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                updateFilterAndResetPage(() => setSearch(e.target.value));
                setShowSuggestions(true);
              }}
              placeholder={t.boutiquePage.searchPlaceholder}
              aria-label={t.boutiquePage.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm focus:border-tejstitch-wine focus:outline-none"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                aria-label={md.suggestionsTitle}
                className="absolute z-30 left-0 right-0 mt-1.5 rounded-2xl bg-white border border-tejstitch-gold/40 shadow-fashion-lg overflow-hidden"
              >
                <p className="px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-tejstitch-terracotta bg-[#FAF5EC] border-b border-tejstitch-beige">
                  {md.suggestionsTitle}
                </p>
                <ul className="max-h-64 overflow-y-auto divide-y divide-tejstitch-beige/60">
                  {suggestions.map((sg) => (
                    <li key={`${sg.type}-${sg.id}`}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setShowSuggestions(false);
                          router.push(sg.href);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-tejstitch-cream flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-semibold text-tejstitch-charcoal truncate">
                          {locale === 'te' && sg.label_te ? sg.label_te : sg.label}
                        </span>
                        <span className="text-[11px] text-stone-500 shrink-0">{sg.sub}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <select
            value={priceBand}
            onChange={(e) => updateFilterAndResetPage(() => setPriceBand(e.target.value))}
            aria-label={locale === 'te' ? 'ధర పరిధి' : 'Price range INR'}
            className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm"
          >
            {INR_PRICE_BANDS.map((band) => (
              <option key={band.id || 'all'} value={band.id}>
                {locale === 'te' ? band.labelTe : band.labelEn}
              </option>
            ))}
          </select>

          <select
            value={fitType}
            onChange={(e) => updateFilterAndResetPage(() => setFitType(e.target.value as 'all' | 'ready' | 'custom'))}
            aria-label={t.boutiquePage.typeFilter}
            className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm"
          >
            <option value="all">{t.boutiquePage.typeFilter}: {t.tailorsPage.allOption}</option>
            <option value="ready">{t.boutiquePage.readyToWear}</option>
            <option value="custom">{t.boutiquePage.customStitchable}</option>
          </select>

          <div className="flex gap-2">
            <select
              value={ordering}
              onChange={(e) => updateFilterAndResetPage(() => setOrdering(e.target.value))}
              aria-label={t.boutiquePage.sortLabel}
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm"
            >
              <option value="relevance">{md.sortRelevance}</option>
              <option value="-created_at">{md.sortNewest}</option>
              <option value="price_inr">{md.sortPriceLow}</option>
              <option value="-price_inr">{md.sortPriceHigh}</option>
              <option value="-reviews_count">{md.sortPopular}</option>
              <option value="-rating_avg">{md.sortRating}</option>
            </select>

            <button
              type="button"
              onClick={() => updateFilterAndResetPage(() => setWishlistOnly(!wishlistOnly))}
              aria-pressed={wishlistOnly}
              aria-label={t.boutiquePage.saveWishlist}
              className={`min-h-[44px] px-3 rounded-xl border flex items-center justify-center transition-colors ${
                wishlistOnly
                  ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                  : 'bg-tejstitch-ivory text-tejstitch-wine border-tejstitch-beige'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlistOnly ? 'fill-white' : ''}`} />
            </button>
          </div>
        </div>

        {/* Desktop Secondary Filters */}
        {showAdvancedFilters && <div className="hidden lg:block">{renderFacetControls(false)}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => updateFilterAndResetPage(() => setInStockOnly(e.target.checked))}
              className="rounded border-tejstitch-wine text-tejstitch-wine"
            />
            {locale === 'te' ? 'ప్రస్తుతం స్టాక్‌లో ఉన్నవి మాత్రమే' : 'In Stock & Available Only'}
          </label>
          <span className="text-stone-500">
            {md.showingPrefix} {displayedProducts.length} / {totalCount} {md.ofTotalItems}
          </span>
        </div>
      </Card>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={md.mobileDrawerTitle}
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/50"
        >
          <div className="w-full max-w-sm bg-[#FAF5EC] h-full p-5 overflow-y-auto flex flex-col justify-between space-y-6 shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-tejstitch-beige pb-3">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {md.mobileDrawerTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label={t.common.close}
                  className="p-2 rounded-full bg-white text-tejstitch-wine border border-tejstitch-beige"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderFacetControls(true)}
            </div>

            <div className="flex gap-2.5 pt-3 border-t border-tejstitch-beige">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  clearAllFilters();
                  setMobileDrawerOpen(false);
                }}
              >
                {md.clearFiltersBtn}
              </Button>
              <Button variant="primary" className="flex-1" onClick={() => setMobileDrawerOpen(false)}>
                {md.applyFiltersBtn} ({totalCount})
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard
          title={locale === 'te' ? 'బొటిక్ ఉత్పత్తులు లోడ్ కాలేదు' : 'Could not load boutique products'}
          message={error}
          onRetry={loadProducts}
          retryLabel={t.network.retry}
        />
      ) : displayedProducts.length === 0 ? (
        <EmptyStateCard
          title={selectedCategory ? md.emptyCategoryTitle : t.boutiquePage.emptyTitle}
          body={selectedCategory ? md.emptyCategoryBody : t.boutiquePage.emptyBody}
          actionLabel={selectedCategory ? md.exploreTailorsCta : md.clearFiltersBtn}
          onAction={() => {
            if (selectedCategory) {
              router.push(`/tailors?service=${encodeURIComponent(selectedCategory.slug)}`);
            } else {
              clearAllFilters();
            }
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
            ))}
          </div>

          {/* Backend-Driven Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!hasPrev || page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
                {md.prevPage}
              </Button>
              <span className="text-xs sm:text-sm font-semibold text-tejstitch-wine px-2">
                {md.pagePrefix} {page} {md.pageOf} {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasNext || page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {md.nextPage}
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Verified Local Boutiques Strip */}
      {boutiques.length > 0 && (
        <section className="pt-4 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'ధృవీకరించబడిన స్థానిక బొటిక్‌లు' : 'Discover Local Verified Boutiques'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {locale === 'te'
                  ? 'గుంటూరు మరియు ఆంధ్రప్రదేశ్ స్థానిక దుకాణాల నుండి నేరుగా షాపింగ్ చేయండి.'
                  : 'Browse real verified boutique storefronts across Guntur & expandable Indian hubs.'}
              </p>
            </div>
            <Link href="/boutiques" className="text-xs font-bold text-tejstitch-wine inline-flex items-center gap-1 hover:underline">
              {locale === 'te' ? 'అన్ని బొటిక్‌లు చూడండి' : 'All Local Boutiques'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {boutiques.slice(0, 3).map((b) => (
              <Card key={b.id} className="p-4 bg-white border-tejstitch-beige flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl overflow-hidden bg-tejstitch-beige shrink-0">
                  <SafeImage src={b.logo_url || '/images/indian/cat-sarees.jpg'} alt={b.business_name} className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-editorial font-bold text-base text-tejstitch-wine truncate">
                    {locale === 'te' && b.business_name_te ? b.business_name_te : b.business_name}
                  </h3>
                  <p className="text-xs text-stone-500 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-tejstitch-terracotta shrink-0" />
                    {b.address_line ? `${b.address_line}, ` : ''}
                    {b.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => updateFilterAndResetPage(() => setBoutiqueFilter(b.id))}
                    className="text-xs font-bold text-tejstitch-burgundy underline"
                  >
                    {locale === 'te' ? 'ఈ బొటిక్ వస్త్రాలు చూడండి' : 'Filter Store Products'}
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <ProductQuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}

export default function BoutiquePage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-stone-500">...</div>}>
        <BoutiqueContent />
      </Suspense>
    </PublicShell>
  );
}
