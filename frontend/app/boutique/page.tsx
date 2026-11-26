'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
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
  fetchProducts,
  ProductItem,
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

function BoutiqueContent() {
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();
  const { isWishlisted } = useCart();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [tradition, setTradition] = useState(searchParams.get('tradition') || '');
  const [priceBand, setPriceBand] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [fabricFilter, setFabricFilter] = useState('');
  const [occasionFilter, setOccasionFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [boutiqueFilter, setBoutiqueFilter] = useState(searchParams.get('boutique') || '');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [fitType, setFitType] = useState<'all' | 'ready' | 'custom'>('all');
  const [ordering, setOrdering] = useState('-created_at');
  const [wishlistOnly, setWishlistOnly] = useState(searchParams.get('wishlist') === '1');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [boutiques, setBoutiques] = useState<BoutiqueItem[]>([]);
  const [facets, setFacets] = useState<CatalogFacets | null>(null);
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

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const selectedBand = INR_PRICE_BANDS.find((b) => b.id === priceBand);
      const prods = await fetchProducts({
        category: categoryId || undefined,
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
      });
      setProducts(prods);
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [
    categoryId,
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
    t.network.backendUnavailable,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const displayedProducts = useMemo(() => {
    return wishlistOnly ? products.filter((p) => isWishlisted(p.id)) : products;
  }, [products, wishlistOnly, isWishlisted]);

  const selectedCategory = categories.find((c) => c.id === categoryId) || null;
  const activeFilterCount = [
    categoryId,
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

  const clearAllFilters = () => {
    setSearch('');
    setCategoryId('');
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
  };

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

      {/* Visual 12 Indian Category Navigation Strip */}
      {categories.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-tejstitch-terracotta">
              {locale === 'te' ? 'భారతీయ దుస్తులు & కుట్టు విభాగాలు' : 'Shop & Stitch by Indian Category'}
            </h2>
            {categoryId && (
              <button
                type="button"
                onClick={() => setCategoryId('')}
                className="text-xs font-bold text-tejstitch-wine underline"
              >
                {locale === 'te' ? 'అన్ని విభాగాలు' : 'All Categories'}
              </button>
            )}
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setCategoryId('')}
              className={`min-h-[54px] px-4 rounded-2xl border text-xs font-bold shrink-0 flex items-center gap-2 transition-all ${
                !categoryId
                  ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                  : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
              }`}
            >
              <span>{locale === 'te' ? 'అన్నీ చూడండి' : 'All Categories'}</span>
            </button>
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(active ? '' : cat.id)}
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

      {/* Service Category Helper Banner when selecting Custom Stitching or Alterations */}
      {selectedCategory && ['custom-stitching', 'alterations', 'saree-blouse'].includes(selectedCategory.slug) && (
        <Card className="p-4 bg-[#E9F3EF] border-[#BBD8CD] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#1B4D3E]">
            <strong>
              {locale === 'te' && selectedCategory.name_te ? selectedCategory.name_te : selectedCategory.name}:
            </strong>{' '}
            {locale === 'te'
              ? 'ఈ విభాగానికి నేరుగా టైలర్లతో కస్టమ్ కుట్టు అభ్యర్థనలు పంపవచ్చు.'
              : 'Book custom stitching or alterations directly with verified Guntur tailors in our Craft Studio.'}
          </div>
          <div className="flex gap-2">
            <Link href="/studios?tab=blouse">
              <Button size="sm" variant="primary">
                <Scissors className="w-4 h-4" />
                {locale === 'te' ? 'డిజైన్ స్టూడియో' : 'Open Craft Studio'}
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

      {/* 10 Regional Indian Textile Collections */}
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
                onClick={() => setTradition(reg.key)}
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

      {/* Real Backend-Driven Filters */}
      <Card className="p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAdvancedFilters((s) => !s)}
            className="inline-flex items-center gap-2 text-sm font-bold text-tejstitch-wine"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{locale === 'te' ? 'ఫిల్టర్లు & క్రమబద్ధీకరణ' : 'Product Filters & Sorting'}</span>
            {activeFilterCount > 0 && <Badge variant="gold">{activeFilterCount}</Badge>}
          </button>

          <div className="flex items-center gap-3">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-tejstitch-burgundy hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                {locale === 'te' ? 'ఫిల్టర్లు క్లియర్' : 'Clear All'}
              </button>
            )}
          </div>
        </div>

        {/* Primary Search, Category, Sort, Wishlist */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.boutiquePage.searchPlaceholder}
              aria-label={t.boutiquePage.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm focus:border-tejstitch-wine focus:outline-none"
            />
          </div>

          <select
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value)}
            aria-label={locale === 'te' ? 'ధర పరిధి (₹)' : 'Price Range INR'}
            className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm focus:border-tejstitch-wine focus:outline-none"
          >
            {INR_PRICE_BANDS.map((b) => (
              <option key={b.id || 'all'} value={b.id}>
                {locale === 'te' ? b.labelTe : b.labelEn}
              </option>
            ))}
          </select>

          <select
            value={fitType}
            onChange={(e) => setFitType(e.target.value as 'all' | 'ready' | 'custom')}
            aria-label={t.boutiquePage.typeFilter}
            className="w-full min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm focus:border-tejstitch-wine focus:outline-none"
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
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm focus:border-tejstitch-wine focus:outline-none"
            >
              <option value="-created_at">{locale === 'te' ? 'ఇటీవలివి' : 'Newest First'}</option>
              <option value="price_inr">{locale === 'te' ? 'ధర: తక్కువ → ఎక్కువ' : 'Price: Low to High'}</option>
              <option value="-price_inr">{locale === 'te' ? 'ధర: ఎక్కువ → తక్కువ' : 'Price: High to Low'}</option>
              <option value="-reviews_count">{locale === 'te' ? 'అత్యధిక ప్రజాదరణ' : 'Most Popular'}</option>
              <option value="-rating_avg">{locale === 'te' ? 'అత్యధిక రేటింగ్' : 'Top Rated'}</option>
            </select>

            <button
              type="button"
              onClick={() => setWishlistOnly(!wishlistOnly)}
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

        {/* Secondary Real-Facet Filters */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-tejstitch-beige">
            <select
              value={fabricFilter}
              onChange={(e) => setFabricFilter(e.target.value)}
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
              onChange={(e) => setColorFilter(e.target.value)}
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
              onChange={(e) => setSizeFilter(e.target.value)}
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
              onChange={(e) => setOccasionFilter(e.target.value)}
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
              onChange={(e) => setBoutiqueFilter(e.target.value)}
              aria-label={locale === 'te' ? 'విక్రేత / బొటిక్' : 'Seller / Boutique'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
            >
              <option value="">{locale === 'te' ? 'బొటిక్: అన్నీ' : 'Boutique: All'}</option>
              {boutiques.map((b) => (
                <option key={b.id} value={b.id}>
                  {locale === 'te' && b.business_name_te ? b.business_name_te : b.business_name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder={locale === 'te' ? 'నగరం (Guntur)' : 'Location / City'}
                aria-label={locale === 'te' ? 'నగరం' : 'Location'}
                className="w-full min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-xs sm:text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-tejstitch-wine text-tejstitch-wine"
            />
            {locale === 'te' ? 'ప్రస్తుతం స్టాక్‌లో ఉన్నవి మాత్రమే' : 'In Stock & Available Only'}
          </label>
          <span className="text-stone-500">
            {displayedProducts.length} {locale === 'te' ? 'ఉత్పత్తులు చూపించబడుతున్నాయి' : 'items found'}
          </span>
        </div>
      </Card>

      {/* Product Grid */}
      {loading ? (
        <LoadingSkeletonGrid count={4} />
      ) : error ? (
        <ErrorStateCard
          title={locale === 'te' ? 'బొటిక్ ఉత్పత్తులు లోడ్ కాలేదు' : 'Could not load boutique products'}
          message={error}
          onRetry={loadProducts}
          retryLabel={t.network.retry}
        />
      ) : displayedProducts.length === 0 ? (
        <EmptyStateCard
          title={t.boutiquePage.emptyTitle}
          body={
            locale === 'te'
              ? 'ప్రస్తుత ఫిల్టర్లకు సరిపోయే ధృవీకరించబడిన బొటిక్ ఉత్పత్తులు లేవు.'
              : 'No verified boutique products match these filters yet.'
          }
          actionLabel={locale === 'te' ? 'ఫిల్టర్లు క్లియర్ చేయండి' : 'Reset Filters'}
          onAction={clearAllFilters}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
          ))}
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
                    onClick={() => setBoutiqueFilter(b.id)}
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
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-stone-500">Loading Boutique...</div>}>
        <BoutiqueContent />
      </Suspense>
    </PublicShell>
  );
}
