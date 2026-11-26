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
  MapPin,
  Ruler,
  Scissors,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  fetchCategories,
  fetchProducts,
  fetchTailors,
  ProductItem,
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
  const router = useRouter();

  const [serviceQuery, setServiceQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('Guntur');

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tailors, setTailors] = useState<TailorItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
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
      const [cats, tlrs, prods] = await Promise.all([fetchCategories(), fetchTailors(), fetchProducts()]);
      setCategories(cats);
      setTailors(tlrs);
      setProducts(prods);
    } catch {
      setLoadError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [t.network.backendUnavailable]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (serviceQuery.trim()) params.set('q', serviceQuery.trim());
    if (locationQuery.trim()) params.set('city', locationQuery.trim());
    router.push(`/tailors?${params.toString()}`);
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
      <section className="relative bg-tejstitch-cream border-b border-tejstitch-beige">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-5 min-w-0"
          >
            <Badge variant="rose" className="px-3.5 py-1.5 text-xs sm:text-sm max-w-full">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="min-w-0">{t.hero.badge}</span>
            </Badge>

            <h1 className="font-editorial text-3xl sm:text-5xl lg:text-6xl font-bold text-tejstitch-wine leading-[1.16] break-words">
              {t.hero.title}
            </h1>

            <p className="text-base sm:text-lg text-stone-700 max-w-2xl leading-relaxed">{t.hero.subtitle}</p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap gap-3">
              <Link href="/tailors">
                <Button variant="primary" size="lg">
                  <Scissors className="w-5 h-5" />
                  {t.hero.ctaStitch}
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

            {/* Search by Service & Location */}
            <form
              onSubmit={handleSearch}
              className="bg-white rounded-2xl border border-tejstitch-beige shadow-fashion p-3 flex flex-col sm:flex-row gap-2.5 min-w-0"
            >
              <div className="flex-1 min-w-0 flex items-center gap-2 px-3 min-h-[48px] rounded-xl bg-tejstitch-cream/60">
                <Search className="w-4 h-4 text-tejstitch-wine shrink-0" />
                <input
                  type="text"
                  value={serviceQuery}
                  onChange={(e) => setServiceQuery(e.target.value)}
                  placeholder={t.hero.searchServicePlaceholder}
                  aria-label={t.hero.searchServicePlaceholder}
                  className="w-full min-w-0 bg-transparent text-sm sm:text-base text-tejstitch-charcoal placeholder:text-stone-500 focus:outline-none"
                />
              </div>
              <div className="sm:w-52 min-w-0 flex items-center gap-2 px-3 min-h-[48px] rounded-xl bg-tejstitch-cream/60">
                <MapPin className="w-4 h-4 text-tejstitch-burgundy shrink-0" />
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
          </motion.div>

          {/* Editorial Photography Grid */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 grid grid-cols-2 gap-4"
          >
            <div className="space-y-4">
              <div className="rounded-3xl overflow-hidden border-2 border-white shadow-fashion-lg h-64 sm:h-72 bg-tejstitch-beige">
                <SafeImage
                  src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"
                  alt="Indian traditional handwoven saree and custom blouse"
                  priority
                  className="w-full h-full"
                />
              </div>
              <Card className="p-4 bg-tejstitch-wine text-white border-none">
                <p className="text-xs uppercase tracking-wider text-tejstitch-rose font-semibold">
                  Guntur Launch
                </p>
                <p className="font-editorial text-lg font-bold mt-0.5">
                  {locale === 'te' ? '100% ధృవీకరించబడిన మహిళా టైలర్లు' : 'Verified Women Tailors & SHGs'}
                </p>
              </Card>
            </div>
            <div className="space-y-4 pt-6">
              <Card className="p-4 bg-white border-tejstitch-beige">
                <p className="text-xs text-stone-500 font-medium">
                  {locale === 'te' ? 'ప్రారంభ ధరలు' : 'Transparent Pricing'}
                </p>
                <p className="font-editorial text-2xl font-bold text-tejstitch-wine mt-0.5">₹380+</p>
                <p className="text-xs text-stone-600">
                  {locale === 'te' ? 'బ్లౌజులు, కుర్తీలు & ఆల్టరేషన్లు' : 'Blouses, Kurtis & Alterations'}
                </p>
              </Card>
              <div className="rounded-3xl overflow-hidden border-2 border-white shadow-fashion-lg h-64 sm:h-72 bg-tejstitch-beige">
                <SafeImage
                  src="https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80"
                  alt="Custom stitched ethnic kurti ensemble"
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
        <Card className="p-4 sm:p-5 bg-white border-tejstitch-beige shadow-fashion-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-burgundy mb-3">
            {t.quickActions.title}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Link href="/tailors">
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
            <Link href="/dashboard">
              <Button variant="outline" className="w-full justify-start text-sm">
                <Ruler className="w-4 h-4 shrink-0" />
                {t.quickActions.myMeasurements}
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

      {/* 7: POPULAR STITCHING CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {t.home.categoriesTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-1">{t.home.categoriesSubtitle}</p>
          </div>
          <Link href="/tailors" className="text-sm font-bold text-tejstitch-wine inline-flex items-center gap-1 hover:underline">
            {t.home.viewAllTailors}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={3} />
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
                : 'Service categories will appear here once configured in Django.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/tailors?service=${encodeURIComponent(cat.slug)}`}>
                <Card className="overflow-hidden h-full hover:border-tejstitch-wine transition-colors group">
                  <div className="h-36 bg-tejstitch-beige overflow-hidden">
                    <SafeImage
                      src={cat.image_url}
                      alt={locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-bold text-base text-tejstitch-charcoal">
                      {locale === 'te' && cat.name_te ? cat.name_te : cat.name}
                    </h3>
                    <p className="text-xs text-stone-600 line-clamp-2">
                      {locale === 'te' && cat.description_te ? cat.description_te : cat.description}
                    </p>
                    <p className="text-sm font-bold text-tejstitch-wine pt-1">
                      ₹{cat.base_starting_price_inr}+
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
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

      {/* 9: FEATURED BOUTIQUE PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-tejstitch-wine">
              {t.home.featuredBoutiqueTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-1">{t.home.featuredBoutiqueSubtitle}</p>
          </div>
          <Link href="/boutique">
            <Button variant="outline" size="sm">
              {t.home.viewAllBoutique}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={3} />
        ) : loadError ? (
          <ErrorStateCard
            title={locale === 'te' ? 'బొటిక్ ఉత్పత్తులు లోడ్ కాలేదు' : 'Unable to fetch boutique catalogue'}
            message={loadError}
            onRetry={loadMarketplace}
            retryLabel={t.network.retry}
          />
        ) : products.length === 0 ? (
          <EmptyStateCard title={t.boutiquePage.emptyTitle} body={t.boutiquePage.emptyBody} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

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
          <div className="lg:col-span-5 min-h-[280px] bg-tejstitch-burgundy">
            <SafeImage
              src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80"
              alt="Women tailoring workshop and handcrafted fabrics"
              className="w-full h-full"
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
                  ? 'ధన్యవాదాలు! ఇమెయిల్ అప్‌డేట్ సర్వీస్ దశ 5లో యాక్టివేట్ అవుతుంది.'
                  : 'Email validated! Newsletter delivery persistence will be activated in Phase 5.'}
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
