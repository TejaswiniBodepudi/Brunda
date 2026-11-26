'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  HelpCircle,
  Layers,
  MapPin,
  Palette,
  Ruler,
  Scissors,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { AP_REGIONAL_WEAVES } from '@/components/studios/FabricExplorer';
import { useI18n } from '@/lib/i18n';
import {
  BoutiqueItem,
  fetchBoutiques,
  fetchCategories,
  fetchProducts,
  fetchSearchSuggestions,
  fetchTailors,
  ProductItem,
  SearchSuggestionItem,
  ServiceCategory,
  TailorItem,
} from '@/lib/api/catalog';
import { PublicShell } from '@/components/layout/PublicShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';
import { TailorCard } from '@/components/marketplace/TailorCard';
import { ProductCard } from '@/components/marketplace/ProductCard';

const newsletterSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});
type NewsletterValues = z.infer<typeof newsletterSchema>;

export default function HomePage() {
  const { t, locale } = useI18n();
  const hs = t.marketplaceDiscovery.homeSections;
  const router = useRouter();

  const [serviceQuery, setServiceQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('Guntur');
  const [heroSuggestions, setHeroSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [showHeroSuggestions, setShowHeroSuggestions] = useState(false);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tailors, setTailors] = useState<TailorItem[]>([]);
  const [boutiques, setBoutiques] = useState<BoutiqueItem[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<ProductItem[]>([]);
  const [recentProducts, setRecentProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterValues>({ resolver: zodResolver(newsletterSchema) });

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cats, tlrs, btqs, trending, recent] = await Promise.all([
        fetchCategories(),
        fetchTailors(),
        fetchBoutiques(),
        fetchProducts({ ordering: 'relevance', page_size: 4 }),
        fetchProducts({ ordering: '-created_at', page_size: 8 }),
      ]);
      setCategories(cats);
      setTailors(tlrs);
      setBoutiques(btqs);
      setTrendingProducts(trending.slice(0, 4));
      const trendingIds = new Set(trending.slice(0, 4).map((p) => p.id));
      const distinctRecent = recent.filter((p) => !trendingIds.has(p.id));
      setRecentProducts((distinctRecent.length > 0 ? distinctRecent : recent).slice(0, 4));
    } catch {
      setLoadError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [t.network.backendUnavailable]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  useEffect(() => {
    const q = serviceQuery.trim();
    if (q.length < 2) {
      setHeroSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchSearchSuggestions(q)
        .then(setHeroSuggestions)
        .catch(() => setHeroSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [serviceQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (serviceQuery.trim()) params.set('q', serviceQuery.trim());
    if (locationQuery.trim()) params.set('city', locationQuery.trim());
    router.push(`/boutique?${params.toString()}`);
  };

  const onNewsletterSubmit = () => {
    setNewsletterSaved(true);
    reset();
  };

  const steps = [
    {
      num: '01',
      icon: Scissors,
      titleEn: 'Choose Your Tailor or Style',
      titleTe: 'మీ టైలర్ లేదా డిజైన్‌ను ఎంచుకోండి',
      descEn: 'Browse verified women tailors and SHGs in Guntur with clear prices.',
      descTe: 'గుంటూరులోని ధృవీకరించబడిన మహిళా టైలర్లు మరియు స్పష్టమైన ధరలను చూడండి.',
    },
    {
      num: '02',
      icon: Ruler,
      titleEn: 'Share Simple Measurements',
      titleTe: 'సులభంగా కొలతలు ఇవ్వండి',
      descEn: 'Use your saved fit profile, sample blouse/kurti, or request home assistance.',
      descTe: 'సేవ్ చేసిన కొలతలు వాడండి లేదా ఇంటి వద్ద సహాయం కోరండి.',
    },
    {
      num: '03',
      icon: Sparkles,
      titleEn: 'Careful Stitching & Check',
      titleTe: 'శ్రద్ధగా కుట్టు & నాణ్యత తనిఖీ',
      descEn: 'Your tailor confirms details and keeps you updated at every step.',
      descTe: 'టైలర్ ప్రతి దశను అప్‌డేట్ చేస్తారు, చక్కటి ఫినిషింగ్‌తో సిద్ధం చేస్తారు.',
    },
    {
      num: '04',
      icon: Truck,
      titleEn: 'Doorstep Delivery & Support',
      titleTe: 'ఇంటి వద్దకు డెలివరీ',
      descEn: 'Receive your stitched outfit at home with alteration support when needed.',
      descTe: 'సమయానికి ఇంటి వద్ద డెలివరీ మరియు అవసరమైతే ఆల్టరేషన్ సహాయం.',
    },
  ];

  const communityStories = [
    {
      name: 'Padma Kumari',
      area: 'Brodipet, Guntur',
      quoteEn:
        'Ordering my pattu saree blouse in Telugu without calling multiple shops saved me so much time.',
      quoteTe:
        'అనేక షాపులకు ఫోన్ చేయకుండానే తెలుగులో నా పట్టు బ్లౌజ్ ఆర్డర్ చేయడం చాలా సులభంగా అనిపించింది.',
    },
    {
      name: 'Lakshmi Devi (SHG Tailor)',
      area: 'Arundalpet, Guntur',
      quoteEn:
        'Having clear buttons for New Orders and Earnings in Telugu lets us work from home with confidence.',
      quoteTe:
        'కొత్త ఆర్డర్లు, నా ఆదాయం వంటివి తెలుగులో స్పష్టంగా ఉండటంతో ఇంటి నుండే ధైర్యంగా పని చేస్తున్నాము.',
    },
    {
      name: 'Sravani Reddy',
      area: 'Lakshmipuram, Guntur',
      quoteEn:
        'Being able to see verified Guntur boutiques and Mangalagiri cottons in one place feels wonderful.',
      quoteTe:
        'గుంటూరులోని ధృవీకరించబడిన బొటిక్‌లు, మంగళగిరి కాటన్‌లను ఒకే చోట చూడటం చాలా బాగుంది.',
    },
  ];

  return (
    <PublicShell>
      {/* 1–6: HERO SECTION + SEARCH */}
      <section className="relative handloom-surface border-b border-tejstitch-beige">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-5 min-w-0"
          >
            <div className="flex flex-wrap gap-2">
              <Badge variant="gold" className="px-3.5 py-1.5 text-xs sm:text-sm max-w-full">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="min-w-0">{t.hero.badge}</span>
              </Badge>
              <Badge variant="deepgreen" className="px-3 py-1.5 text-xs">
                {locale === 'te' ? 'మంగళగిరి • ఉప్పాడ • గుంటూరు' : 'Mangalagiri • Uppada • Guntur'}
              </Badge>
            </div>

            <h1 className="font-editorial text-3xl sm:text-5xl lg:text-6xl font-bold text-tejstitch-wine leading-[1.16] break-words">
              {t.hero.title}
            </h1>

            <p className="text-base sm:text-lg text-stone-700 max-w-2xl leading-relaxed">{t.hero.subtitle}</p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap gap-3">
              <Link href="/studios?tab=blouse">
                <Button variant="primary" size="lg">
                  <Scissors className="w-5 h-5" />
                  {locale === 'te' ? 'బ్లౌజ్ డిజైన్ స్టూడియో' : 'Design Your Blouse'}
                </Button>
              </Link>
              <Link href="/tailors">
                <Button variant="outline" size="lg">
                  <MapPin className="w-5 h-5" />
                  {t.hero.ctaFindTailor}
                </Button>
              </Link>
              <Link href="/boutique">
                <Button variant="secondary" size="lg">
                  <ShoppingBag className="w-5 h-5" />
                  {t.hero.ctaShopBoutique}
                </Button>
              </Link>
            </div>

            {/* Search by Product, Fabric, Tailor & Location */}
            <div className="relative">
              <form
                onSubmit={handleSearch}
                className="bg-white rounded-2xl border border-tejstitch-gold/30 shadow-fashion p-3 flex flex-col sm:flex-row gap-2.5 min-w-0"
              >
                <div className="flex-1 min-w-0 flex items-center gap-2 px-3 min-h-[48px] rounded-xl bg-tejstitch-ivory">
                  <Search className="w-4 h-4 text-tejstitch-wine shrink-0" />
                  <input
                    type="text"
                    value={serviceQuery}
                    onFocus={() => setShowHeroSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowHeroSuggestions(false), 180)}
                    onChange={(e) => {
                      setServiceQuery(e.target.value);
                      setShowHeroSuggestions(true);
                    }}
                    placeholder={t.hero.searchServicePlaceholder}
                    aria-label={t.hero.searchServicePlaceholder}
                    className="w-full min-w-0 bg-transparent text-sm sm:text-base text-tejstitch-charcoal placeholder:text-stone-500 focus:outline-none"
                  />
                </div>
                <div className="sm:w-52 min-w-0 flex items-center gap-2 px-3 min-h-[48px] rounded-xl bg-tejstitch-ivory">
                  <MapPin className="w-4 h-4 text-tejstitch-terracotta shrink-0" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder={t.hero.searchLocationPlaceholder}
                    aria-label={t.hero.searchLocationPlaceholder}
                    className="w-full min-w-0 bg-transparent text-sm sm:text-base text-tejstitch-charcoal placeholder:text-stone-500 focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="primary" className="shrink-0">
                  {t.hero.searchButton}
                </Button>
              </form>

              {showHeroSuggestions && heroSuggestions.length > 0 && (
                <div
                  role="listbox"
                  aria-label={t.marketplaceDiscovery.suggestionsTitle}
                  className="absolute z-30 left-0 right-0 mt-1.5 rounded-2xl bg-white border border-tejstitch-gold/40 shadow-fashion-lg overflow-hidden"
                >
                  <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-tejstitch-terracotta bg-[#FAF5EC] border-b border-tejstitch-beige">
                    {t.marketplaceDiscovery.suggestionsTitle}
                  </p>
                  <ul className="max-h-60 overflow-y-auto divide-y divide-tejstitch-beige/60">
                    {heroSuggestions.map((sg) => (
                      <li key={`${sg.type}-${sg.id}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setShowHeroSuggestions(false);
                            router.push(sg.href);
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-tejstitch-cream flex items-center justify-between gap-2 text-xs sm:text-sm"
                        >
                          <span className="font-semibold text-tejstitch-charcoal truncate">
                            {locale === 'te' && sg.label_te ? sg.label_te : sg.label}
                          </span>
                          <span className="text-xs text-stone-500 shrink-0">{sg.sub}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>

          {/* Authentic Indian Editorial Photography Grid */}
          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-5 grid grid-cols-2 gap-4"
          >
            <div className="space-y-4">
              <div className="rounded-3xl overflow-hidden border-2 border-white shadow-fashion-lg h-64 sm:h-72 bg-tejstitch-beige">
                <SafeImage
                  src="/images/indian/hero-ap-saree.jpg"
                  alt="Indian woman in maroon and gold Mangalagiri silk saree with tailored maggam blouse"
                  priority
                  className="w-full h-full object-top"
                />
              </div>
              <Card className="p-4 bg-[#1B4D3E] text-white border-none">
                <p className="text-xs uppercase tracking-wider text-tejstitch-goldLight font-semibold">
                  {locale === 'te' ? 'ఆంధ్రప్రదేశ్ ప్రత్యేకత' : 'Guntur & Andhra Pradesh'}
                </p>
                <p className="font-editorial text-lg font-bold mt-0.5">
                  {locale === 'te' ? '100% ధృవీకరించబడిన మహిళా టైలర్లు' : 'Verified Women Tailors & SHGs'}
                </p>
              </Card>
            </div>
            <div className="space-y-4 pt-6">
              <Card className="p-4 bg-white border-tejstitch-gold/40">
                <p className="text-xs text-stone-500 font-medium">
                  {locale === 'te' ? 'ప్రారంభ కుట్టు ధరలు' : 'Transparent Stitching'}
                </p>
                <p className="font-editorial text-2xl font-bold text-tejstitch-wine mt-0.5">₹380+</p>
                <p className="text-xs text-stone-600">
                  {locale === 'te' ? 'బ్లౌజులు, కుర్తీలు & లంగా వోణీ' : 'Blouses, Kurtis & Half Sarees'}
                </p>
              </Card>
              <div className="rounded-3xl overflow-hidden border-2 border-white shadow-fashion-lg h-64 sm:h-72 bg-tejstitch-beige">
                <SafeImage
                  src="/images/indian/cat-blouses.jpg"
                  alt="Handcrafted bridal maggam zardosi maroon saree blouse"
                  priority
                  className="w-full h-full"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 5 LARGE SIMPLE CUSTOMER BUTTONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-5 relative z-10">
        <Card className="p-4 sm:p-5 bg-white border-tejstitch-gold/30 shadow-fashion-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-terracotta mb-3">
            {t.quickActions.title}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Link href="/studios?tab=blouse">
              <Button variant="primary" className="w-full justify-start text-sm">
                <Scissors className="w-4 h-4 shrink-0" />
                {t.quickActions.stitchDress}
              </Button>
            </Link>
            <Link href="/tailors?availability=available">
              <Button variant="outline" className="w-full justify-start text-sm">
                <MapPin className="w-4 h-4 shrink-0" />
                {t.quickActions.findTailor}
              </Button>
            </Link>
            <Link href="/boutique">
              <Button variant="secondary" className="w-full justify-start text-sm">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                {t.quickActions.shopBoutique}
              </Button>
            </Link>
            <Link href="/fabrics">
              <Button variant="outline" className="w-full justify-start text-sm">
                <Palette className="w-4 h-4 shrink-0" />
                {t.nav.fabrics}
              </Button>
            </Link>
            <Link href="/contact" className="col-span-2 sm:col-span-1">
              <Button variant="ghost" className="w-full justify-start text-sm border border-tejstitch-beige">
                <HelpCircle className="w-4 h-4 shrink-0 text-tejstitch-wine" />
                {t.quickActions.needHelp}
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* 7: INDIAN CATEGORIES (ALL CATEGORIES FROM DB) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="terracotta" className="mb-2">
              {categories.length || 13}{' '}
              {locale === 'te' ? 'భారతీయ ఫ్యాషన్ & కుట్టు విభాగాలు' : 'Indian Fashion & Stitching Categories'}
            </Badge>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {t.home.categoriesTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-1">{t.home.categoriesSubtitle}</p>
          </div>
          <Link href="/boutique" className="text-sm font-bold text-tejstitch-wine inline-flex items-center gap-1 hover:underline">
            {t.home.viewAllBoutique}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={4} />
        ) : loadError ? (
          <ErrorStateCard
            title={locale === 'te' ? 'సర్వర్‌కు కనెక్ట్ కాలేకపోయాము' : 'Could not load live marketplace data'}
            message={loadError}
            onRetry={loadMarketplace}
            retryLabel={t.network.retry}
          />
        ) : categories.length === 0 ? (
          <EmptyStateCard
            title={locale === 'te' ? 'విభాగాలు అందుబాటులో లేవు' : 'No stitching categories found'}
            body={
              locale === 'te'
                ? 'సేవా విభాగాలు త్వరలో జోడించబడతాయి.'
                : 'Service categories will appear here once added.'
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const targetHref =
                cat.slug === 'fabrics-materials'
                  ? '/fabrics'
                  : ['custom-stitching', 'alterations'].includes(cat.slug)
                  ? `/tailors?service=${encodeURIComponent(cat.slug)}`
                  : `/boutique?category=${encodeURIComponent(cat.id)}`;
              return (
                <Link key={cat.id} href={targetHref}>
                  <Card className="overflow-hidden h-full hover:border-tejstitch-gold transition-colors group bg-white">
                    <div className="h-32 bg-tejstitch-beige overflow-hidden">
                      <SafeImage
                        src={cat.image_url}
                        alt={locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <h3 className="font-bold text-sm text-tejstitch-charcoal line-clamp-1">
                        {locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                      </h3>
                      <p className="text-[11px] text-stone-600 line-clamp-2">
                        {locale === 'te' && cat.description_te ? cat.description_te : cat.description}
                      </p>
                      <p className="text-xs font-bold text-tejstitch-wine pt-0.5">
                        ₹{cat.base_starting_price_inr}+
                      </p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* ANDHRA PRADESH REGIONAL WEAVES + INTERACTIVE DESIGN STUDIOS */}
      <section className="bg-[#FAF5EC] border-y border-tejstitch-beige py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-1">
              <Badge variant="deepgreen">
                {locale === 'te' ? 'ఆంధ్రప్రదేశ్ & దక్షిణ భారత వారసత్వం' : 'Andhra Pradesh & South Indian Craft'}
              </Badge>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
                {locale === 'te'
                  ? 'మంగళగిరి, ఉప్పాడ, గద్వాల్, వెంకటగిరి & కలంకారీ'
                  : 'Regional Handloom & Heritage Textile Traditions'}
              </h2>
              <p className="text-sm text-stone-600">
                {locale === 'te'
                  ? 'బొటిక్ విక్రేతలు జోడించిన అసలైన వస్త్రాలను అన్వేషించడానికి నేతపై క్లిక్ చేయండి.'
                  : 'Explore seller-verified weaves from Guntur and Andhra Pradesh, ready to shop or custom stitch.'}
              </p>
            </div>
            <Link href="/fabrics">
              <Button variant="outline" size="sm">
                <Palette className="w-4 h-4" />
                {locale === 'te' ? 'ఫ్యాబ్రిక్ ఎక్స్‌ప్లోరర్ చూడండి' : 'Open Fabric Explorer'}
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {AP_REGIONAL_WEAVES.map((weave) => (
              <Link key={weave.id} href={`/fabrics?region=${encodeURIComponent(weave.regionKey)}`}>
                <Card className="overflow-hidden h-full bg-white hover:border-tejstitch-wine transition-all group">
                  <div className="h-36 bg-tejstitch-beige overflow-hidden">
                    <SafeImage
                      src={weave.image}
                      alt={locale === 'te' ? weave.titleTe : weave.titleEn}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-tejstitch-terracotta">
                      {locale === 'te' ? weave.originTe : weave.originEn}
                    </p>
                    <h3 className="font-editorial text-lg font-bold text-tejstitch-wine">
                      {locale === 'te' ? weave.titleTe : weave.titleEn}
                    </h3>
                    <p className="text-xs text-stone-600 line-clamp-2">
                      {locale === 'te' ? weave.noteTe : weave.noteEn}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'Ikat', en: 'Ikat', te: 'ఇక్కత్' },
              { key: 'Banarasi', en: 'Banarasi', te: 'బనారసీ' },
              { key: 'Kanchipuram', en: 'Kanchipuram', te: 'కంచి పట్టు' },
              { key: 'Chikankari', en: 'Chikankari', te: 'చికన్‌కారీ' },
            ].map((reg) => (
              <Link key={reg.key} href={`/boutique?tradition=${encodeURIComponent(reg.key)}`}>
                <span className="inline-flex items-center min-h-[38px] px-4 rounded-full bg-white border border-tejstitch-beige text-xs font-semibold text-tejstitch-wine hover:border-tejstitch-gold transition-colors">
                  {locale === 'te' ? reg.te : reg.en} →
                </span>
              </Link>
            ))}
          </div>

          {/* 3 Interactive Craft Studio Entry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            <Card className="p-6 bg-white border-tejstitch-gold/40 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="h-11 w-11 rounded-2xl bg-tejstitch-wine text-white flex items-center justify-center">
                  <Scissors className="w-5 h-5" />
                </span>
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'బ్లౌజ్ డిజైన్ స్టూడియో' : 'Blouse Design Studio'}
                </h3>
                <p className="text-sm text-stone-600">
                  {locale === 'te'
                    ? 'నెక్, స్లీవ్స్, బ్యాక్ డిజైన్, మగ్గం వర్క్ మరియు నమూనా ఫోటోలతో కొటేషన్ పొందండి.'
                    : 'Pick boat, sweetheart, potli back, maggam embroidery & send straight to a tailor.'}
                </p>
              </div>
              <Link href="/studios?tab=blouse">
                <Button variant="primary" size="sm" className="w-full">
                  {locale === 'te' ? 'స్టూడియో తెరవండి' : 'Open Blouse Studio'}
                </Button>
              </Link>
            </Card>

            <Card className="p-6 bg-white border-tejstitch-gold/40 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="h-11 w-11 rounded-2xl bg-[#1B4D3E] text-white flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </span>
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'అవుట్‌ఫిట్ కస్టమైజేషన్' : 'Outfit Customization Studio'}
                </h3>
                <p className="text-sm text-stone-600">
                  {locale === 'te'
                    ? 'కుర్తీ, లంగా వోణీ, సల్వార్, లెహంగా మరియు పురుషుల కుర్తాలను మీ కొలతలతో కుట్టించుకోండి.'
                    : 'Customize kurtis, Langa Voni, salwar suits, lehengas, or men’s kurtas with your measurements.'}
                </p>
              </div>
              <Link href="/studios?tab=outfit">
                <Button variant="outline" size="sm" className="w-full">
                  {locale === 'te' ? 'వస్త్ర డిజైన్ ప్రారంభించండి' : 'Customize an Outfit'}
                </Button>
              </Link>
            </Card>

            <Card className="p-6 bg-white border-tejstitch-gold/40 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="h-11 w-11 rounded-2xl bg-tejstitch-terracotta text-white flex items-center justify-center">
                  <Palette className="w-5 h-5" />
                </span>
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'ఫ్యాబ్రిక్ ఎక్స్‌ప్లోరర్' : 'Indian Fabric Explorer'}
                </h3>
                <p className="text-sm text-stone-600">
                  {locale === 'te'
                    ? 'నేతల టెక్స్చర్, రంగుల స్వాచ్‌లు మరియు స్థానిక బొటిక్ ధరలను చూడండి.'
                    : 'Browse real seller colour swatches, regional weave textures, stock counts & boutique pricing.'}
                </p>
              </div>
              <Link href="/fabrics">
                <Button variant="secondary" size="sm" className="w-full">
                  {locale === 'te' ? 'ఫ్యాబ్రిక్స్ చూడండి' : 'Explore Fabrics'}
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>

      {/* 8: FEATURED VERIFIED TAILORS */}
      <section className="bg-white/70 border-y border-tejstitch-beige py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
                {t.home.featuredTailorsTitle}
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-1">{t.home.featuredTailorsSubtitle}</p>
            </div>
            <Link href="/tailors">
              <Button variant="outline" size="sm">
                {t.home.viewAllTailors}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {loading ? (
            <LoadingSkeletonGrid count={3} />
          ) : loadError ? (
            <ErrorStateCard
              title={locale === 'te' ? 'టైలర్లను లోడ్ చేయలేకపోయాము' : 'Unable to fetch verified tailors'}
              message={loadError}
              onRetry={loadMarketplace}
              retryLabel={t.network.retry}
            />
          ) : tailors.length === 0 ? (
            <EmptyStateCard
              title={t.tailorsPage.emptyTitle}
              body={t.tailorsPage.emptyBody}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tailors.slice(0, 3).map((tailor) => (
                <TailorCard key={tailor.id} tailor={tailor} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9: TRENDING INDIAN FASHION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="gold" className="mb-2">{hs.trendingBadge}</Badge>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {hs.trendingTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-1">{hs.trendingSubtitle}</p>
          </div>
          <Link href="/boutique?ordering=relevance">
            <Button variant="outline" size="sm">
              {t.home.viewAllBoutique}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={4} />
        ) : loadError ? (
          <ErrorStateCard
            title={locale === 'te' ? 'బొటిక్ ఉత్పత్తులు లోడ్ కాలేదు' : 'Unable to fetch boutique catalogue'}
            message={loadError}
            onRetry={loadMarketplace}
            retryLabel={t.network.retry}
          />
        ) : trendingProducts.length === 0 ? (
          <EmptyStateCard title={t.boutiquePage.emptyTitle} body={t.boutiquePage.emptyBody} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* FEATURED LOCAL BOUTIQUES + TRADITIONAL & CONTEMPORARY COLLECTIONS */}
      <section className="bg-[#FAF5EC] border-y border-tejstitch-beige py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Featured Local Boutiques */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge variant="deepgreen" className="mb-2">{hs.localBoutiquesBadge}</Badge>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
                  {hs.localBoutiquesTitle}
                </h2>
                <p className="text-sm sm:text-base text-stone-600 mt-1">{hs.localBoutiquesSubtitle}</p>
              </div>
              <Link href="/boutiques">
                <Button variant="outline" size="sm">
                  {hs.exploreBoutiquesBtn}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            {boutiques.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {boutiques.slice(0, 3).map((b) => (
                  <Link key={b.id} href={`/boutique?boutique=${encodeURIComponent(b.id)}`}>
                    <Card className="p-5 bg-white border-tejstitch-beige hover:border-tejstitch-gold h-full flex items-center gap-4">
                      <div className="h-16 w-16 rounded-2xl overflow-hidden bg-tejstitch-beige shrink-0">
                        <SafeImage
                          src={b.logo_url || '/images/indian/cat-sarees.jpg'}
                          alt={b.business_name}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-editorial text-lg font-bold text-tejstitch-wine truncate">
                          {locale === 'te' && b.business_name_te ? b.business_name_te : b.business_name}
                        </h3>
                        <p className="text-xs text-stone-500 flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-tejstitch-terracotta shrink-0" />
                          {b.address_line ? `${b.address_line}, ` : ''}
                          {b.city}
                        </p>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Traditional & Contemporary Collections */}
          <div className="space-y-6">
            <div>
              <Badge variant="terracotta" className="mb-2">{hs.collectionsBadge}</Badge>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
                {hs.collectionsTitle}
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-1">{hs.collectionsSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  href: '/boutique?occasion=Bridal',
                  img: '/images/indian/hero-ap-saree.jpg',
                  title: hs.colBridalTitle,
                  desc: hs.colBridalDesc,
                },
                {
                  href: '/boutique?occasion=Festive',
                  img: '/images/indian/fabric-uppada.jpg',
                  title: hs.colFestiveTitle,
                  desc: hs.colFestiveDesc,
                },
                {
                  href: '/boutique?ready_to_wear=true',
                  img: '/images/indian/cat-kurtis.jpg',
                  title: hs.colReadyTitle,
                  desc: hs.colReadyDesc,
                },
                {
                  href: '/boutique?supports_custom_stitch=true',
                  img: '/images/indian/fabric-kalamkari.jpg',
                  title: hs.colCustomTitle,
                  desc: hs.colCustomDesc,
                },
              ].map((col) => (
                <Link key={col.href} href={col.href}>
                  <Card className="overflow-hidden h-full bg-white hover:border-tejstitch-wine transition-all group">
                    <div className="h-36 bg-tejstitch-beige overflow-hidden">
                      <SafeImage
                        src={col.img}
                        alt={col.title}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4 space-y-1">
                      <h3 className="font-editorial text-lg font-bold text-tejstitch-wine">{col.title}</h3>
                      <p className="text-xs text-stone-600 line-clamp-2">{col.desc}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* RECENTLY ADDED PRODUCTS */}
      {recentProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="beige" className="mb-2">{hs.recentBadge}</Badge>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
                {hs.recentTitle}
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-1">{hs.recentSubtitle}</p>
            </div>
            <Link href="/boutique?ordering=-created_at">
              <Button variant="outline" size="sm">
                {t.home.viewAllBoutique}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 10: HOW TEJSTITCH WORKS */}
      <section className="bg-tejstitch-beige/45 border-y border-tejstitch-beige py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {t.home.howItWorksTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-700">{t.home.howItWorksSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.num} className="p-6 space-y-3 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="h-11 w-11 rounded-2xl bg-tejstitch-wine text-white flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-editorial text-2xl font-bold text-tejstitch-rose">{step.num}</span>
                  </div>
                  <h3 className="font-bold text-lg text-tejstitch-charcoal">
                    {locale === 'te' ? step.titleTe : step.titleEn}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {locale === 'te' ? step.descTe : step.descEn}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11: WOMEN'S EMPOWERMENT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <Card className="overflow-hidden bg-tejstitch-wine text-white border-none grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-8 sm:p-12 space-y-5 flex flex-col justify-center">
            <Badge variant="rose" className="w-fit bg-white/15 text-tejstitch-cream border-tejstitch-rose/40">
              <HeartHandshake className="w-4 h-4" />
              {locale === 'te' ? 'మహిళా సాధికారత' : 'Women Empowerment & SHGs'}
            </Badge>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold leading-tight">
              {t.home.empowermentTitle}
            </h2>
            <p className="text-base text-tejstitch-cream/90 leading-relaxed">{t.home.empowermentBody}</p>
            <div className="pt-2">
              <Link href="/partners">
                <Button className="bg-white text-tejstitch-wine hover:bg-tejstitch-cream" size="lg">
                  <Users className="w-5 h-5" />
                  {t.home.empowermentCta}
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 min-h-[300px] bg-tejstitch-burgundy">
            <SafeImage
              src="/images/indian/tailor-indian-portrait-1.jpg"
              alt="Guntur woman master tailor in her home tailoring workshop"
              priority
              className="w-full h-full object-top"
            />
          </div>
        </Card>
      </section>

      {/* 12: CUSTOMER TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 space-y-6">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
            {t.home.testimonialsTitle}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">{t.home.testimonialsNote}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {communityStories.map((story) => (
            <Card key={story.name} className="p-6 space-y-4 bg-white">
              <p className="text-sm sm:text-base text-tejstitch-charcoal leading-relaxed italic">
                &ldquo;{locale === 'te' ? story.quoteTe : story.quoteEn}&rdquo;
              </p>
              <div className="pt-2 border-t border-tejstitch-beige">
                <p className="font-bold text-sm text-tejstitch-wine">{story.name}</p>
                <p className="text-xs text-stone-500">{story.area}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 13 & 14: BECOME A TAILOR + BECOME A BOUTIQUE PARTNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-7 sm:p-8 space-y-4 bg-white border-2 border-tejstitch-beige">
          <span className="inline-flex h-12 w-12 rounded-2xl bg-tejstitch-wine text-white items-center justify-center">
            <Scissors className="w-6 h-6" />
          </span>
          <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.home.becomeTailorTitle}</h2>
          <p className="text-sm sm:text-base text-stone-600">{t.home.becomeTailorBody}</p>
          <Link href="/register?role=tailor" className="inline-block pt-1">
            <Button variant="primary">{t.home.becomeTailorCta}</Button>
          </Link>
        </Card>

        <Card className="p-7 sm:p-8 space-y-4 bg-white border-2 border-tejstitch-beige">
          <span className="inline-flex h-12 w-12 rounded-2xl bg-tejstitch-burgundy text-white items-center justify-center">
            <Store className="w-6 h-6" />
          </span>
          <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.home.becomeBoutiqueTitle}</h2>
          <p className="text-sm sm:text-base text-stone-600">{t.home.becomeBoutiqueBody}</p>
          <Link href="/register?role=boutique" className="inline-block pt-1">
            <Button variant="outline">{t.home.becomeBoutiqueCta}</Button>
          </Link>
        </Card>
      </section>

      {/* CUSTOMER TRUST & SUPPORT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <Card className="p-6 sm:p-8 bg-white border-tejstitch-gold/40 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <span className="h-12 w-12 rounded-2xl bg-[#E9F3EF] text-[#1B4D3E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-terracotta">
                {hs.trustBadge}
              </p>
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{hs.trustTitle}</h2>
              <p className="text-sm text-stone-600">{hs.trustSubtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/contact">
              <Button variant="primary">
                <HelpCircle className="w-4 h-4" />
                {t.tailorDashboard.openSupportDesk}
              </Button>
            </Link>
            <Link href="/privacy">
              <Button variant="outline">{locale === 'te' ? 'గోప్యతా విధానం' : 'Privacy Policy'}</Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* 15: NEWSLETTER / UPDATES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
        <Card className="p-7 sm:p-10 bg-tejstitch-beige/60 border-tejstitch-rose/50 text-center space-y-4">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
            {t.home.newsletterTitle}
          </h2>
          <p className="text-sm text-stone-700 max-w-xl mx-auto">{t.home.newsletterSubtitle}</p>

          {newsletterSaved ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-100 text-emerald-900 px-4 py-3 text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {locale === 'te'
                  ? 'ధన్యవాదాలు! గుంటూరు మరియు ఆంధ్రప్రదేశ్ అప్‌డేట్‌ల కోసం మీ ఇమెయిల్ నమోదైంది.'
                  : 'Thank you! Your email is noted for upcoming Andhra Pradesh weaver & tailor clusters.'}
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onNewsletterSubmit)}
              className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <div className="flex-1 text-left">
                <input
                  type="email"
                  placeholder={t.home.newsletterPlaceholder}
                  aria-label={t.home.newsletterPlaceholder}
                  {...register('email')}
                  className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-4 text-sm text-tejstitch-charcoal focus:border-tejstitch-wine focus:outline-none"
                />
                {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email.message}</p>}
              </div>
              <Button type="submit" variant="primary" className="shrink-0">
                {t.home.newsletterCta}
              </Button>
            </form>
          )}
        </Card>
      </section>
    </PublicShell>
  );
}
