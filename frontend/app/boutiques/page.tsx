'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  Search,
  Star,
  Store,
} from 'lucide-react';
import { BoutiqueItem, fetchBoutiques } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

const EXPANDABLE_INDIAN_HUBS = [
  { city: '', labelEn: 'All Cities', labelTe: 'అన్ని నగరాలు' },
  { city: 'Guntur', labelEn: 'Guntur (Launch Hub)', labelTe: 'గుంటూరు (ప్రారంభ కేంద్రం)' },
  { city: 'Mangalagiri', labelEn: 'Mangalagiri', labelTe: 'మంగళగిరి' },
  { city: 'Vijayawada', labelEn: 'Vijayawada', labelTe: 'విజయవాడ' },
  { city: 'Hyderabad', labelEn: 'Hyderabad', labelTe: 'హైదరాబాద్' },
];

export default function BoutiquesDiscoveryPage() {
  const { locale, t } = useI18n();
  const [city, setCity] = useState('');
  const [search, setSearch] = useState('');
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [boutiques, setBoutiques] = useState<BoutiqueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBoutiques = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchBoutiques({
        city: city.trim() || undefined,
        search: search.trim() || undefined,
      });
      setBoutiques(list);
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [city, search, t.network.backendUnavailable]);

  useEffect(() => {
    loadBoutiques();
  }, [loadBoutiques]);

  const handleUseLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocationNote(
        locale === 'te'
          ? 'బ్రౌజర్ లొకేషన్ అందుబాటులో లేదు; నగరాన్ని ఎంచుకోండి (ప్రస్తుతం గుంటూరు ప్రారంభం).'
          : 'Browser geolocation not supported. Select Guntur or enter your city above.'
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Guntur / Amaravati-Vijayawada bounding box (~15.9..16.7 N, ~79.9..80.9 E)
        const inGunturRegion = latitude >= 15.8 && latitude <= 16.8 && longitude >= 79.8 && longitude <= 81.0;
        if (inGunturRegion) {
          setCity('Guntur');
          setLocationNote(
            locale === 'te'
              ? 'మీరు గుంటూరు / అమరావతి ప్రాంతంలో ఉన్నారు — గుంటూరు బొటిక్‌లు చూపించబడుతున్నాయి.'
              : 'Detected Guntur / Amaravati region — filtering verified Guntur boutiques.'
          );
        } else {
          setCity('');
          setLocationNote(
            locale === 'te'
              ? 'ప్రస్తుతం గుంటూరు ప్రారంభ హబ్ అందుబాటులో ఉంది. అన్ని నగరాల బొటిక్‌లు చూపించబడుతున్నాయి.'
              : 'Showing all verified Indian boutique partners while additional city clusters onboard.'
          );
        }
      },
      () => {
        setLocationNote(
          locale === 'te'
            ? 'లొకేషన్ అనుమతి నిరాకరించబడింది — మీరు నగరాన్ని ఎంచుకోవచ్చు.'
            : 'Location permission declined — use city chips to filter local boutiques.'
        );
      },
      { timeout: 6000 }
    );
  };

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="rounded-3xl handloom-surface border border-tejstitch-gold/40 p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">
              <Store className="w-3.5 h-3.5" />
              {locale === 'te' ? 'స్థానిక బొటిక్ & హ్యాండ్లూమ్ స్టోర్లు' : 'Local Boutique & Loom Discovery'}
            </Badge>
            <Badge variant="deepgreen">
              {locale === 'te' ? 'గుంటూరు ప్రారంభం • భారతదేశ విస్తరణకు సిద్ధం' : 'Guntur-First Launch • India-Ready Architecture'}
            </Badge>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'ధృవీకరించబడిన స్థానిక బొటిక్‌లను కనుగొనండి' : 'Discover Verified Local Indian Boutiques'}
          </h1>
          <p className="text-sm sm:text-base text-stone-700 max-w-2xl">
            {locale === 'te'
              ? 'గుంటూరు మరియు ఆంధ్రప్రదేశ్‌లోని బొటిక్ విక్రేతలు, మంగళగిరి వీవర్స్ మరియు ఎంబ్రాయిడరీ స్టూడియోల నుండి నేరుగా షాపింగ్ చేయండి.'
              : 'Explore real local boutique storefronts, store addresses, and woven saree or ethnic collections verified on TEJSTITCH.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {EXPANDABLE_INDIAN_HUBS.map((hub) => {
              const active = city.toLowerCase() === hub.city.toLowerCase();
              return (
                <button
                  key={hub.city || 'all'}
                  type="button"
                  onClick={() => setCity(hub.city)}
                  className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                      : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  {locale === 'te' ? hub.labelTe : hub.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Geolocation Bar */}
        <Card className="p-4 sm:p-5 bg-white space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={locale === 'te' ? 'బొటిక్ పేరు లేదా వస్త్రం...' : 'Search boutique name or craft...'}
                aria-label="Search boutique"
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm"
              />
            </div>
            <div className="sm:col-span-4 relative">
              <MapPin className="w-4 h-4 text-tejstitch-terracotta absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={locale === 'te' ? 'నగరం / ప్రాంతం (Guntur)' : 'City / Area (Guntur, Brodipet...)'}
                aria-label="Filter boutique city"
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-tejstitch-beige bg-tejstitch-ivory text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <Button variant="outline" className="w-full min-h-[44px] text-xs sm:text-sm" onClick={handleUseLocation}>
                <LocateFixed className="w-4 h-4" />
                <span>{locale === 'te' ? 'నా ప్రాంతం గుర్తించండి' : 'Detect Nearby City'}</span>
              </Button>
            </div>
          </div>
          {locationNote && <p className="text-xs font-medium text-tejstitch-deepgreen">{locationNote}</p>}
        </Card>

        {/* Boutiques Grid */}
        {loading ? (
          <LoadingSkeletonGrid count={3} />
        ) : error ? (
          <ErrorStateCard
            title={locale === 'te' ? 'బొటిక్‌లు లోడ్ కాలేదు' : 'Could not load boutiques'}
            message={error}
            onRetry={loadBoutiques}
            retryLabel={t.network.retry}
          />
        ) : boutiques.length === 0 ? (
          <EmptyStateCard
            title={locale === 'te' ? 'ఈ నగరంలో ధృవీకరించబడిన బొటిక్‌లు లేవు' : 'No verified boutiques found in this area yet'}
            body={
              locale === 'te'
                ? 'గుంటూరు విక్రేతలు యాక్టివ్‌గా ఉన్నారు; ఇతర ప్రాంతాలు త్వరలో జోడించబడతాయి.'
                : 'Currently verified boutiques are active in Guntur. Clear the city filter to see all verified partners.'
            }
            actionLabel={locale === 'te' ? 'అన్ని నగరాలు చూడండి' : 'Show All Boutiques'}
            onAction={() => {
              setCity('');
              setSearch('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {boutiques.map((b) => (
              <Card key={b.id} className="overflow-hidden bg-white border-tejstitch-beige hover:border-tejstitch-gold flex flex-col justify-between">
                <div>
                  <div className="h-48 bg-tejstitch-beige relative overflow-hidden">
                    <SafeImage
                      src={b.cover_image_url || b.logo_url || '/images/indian/cat-mens-ethnic.jpg'}
                      alt={b.business_name}
                      className="w-full h-full"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge variant="deepgreen">
                        <CheckCircle2 className="w-3 h-3" />
                        {locale === 'te' ? 'ధృవీకరించబడిన స్టోర్' : 'Verified Boutique'}
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-tejstitch-wine inline-flex items-center gap-1 shadow-sm">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {Number(b.rating_avg || 0).toFixed(1)} ({b.reviews_count})
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                    <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                      {locale === 'te' && b.business_name_te ? b.business_name_te : b.business_name}
                    </h2>
                    <p className="text-xs text-stone-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-tejstitch-terracotta shrink-0" />
                      <span>
                        {b.address_line ? `${b.address_line}, ` : ''}
                        {b.city}, {b.state}
                      </span>
                    </p>
                    {b.opening_hours && (
                      <p className="text-xs text-stone-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        {b.opening_hours}
                      </p>
                    )}
                    {b.description && <p className="text-sm text-stone-700 line-clamp-2">{b.description}</p>}
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link href={`/boutique?boutique=${encodeURIComponent(b.id)}`}>
                    <Button variant="primary" className="w-full">
                      <span>{locale === 'te' ? 'స్టోర్ ఉత్పత్తులు చూడండి' : 'Shop Boutique Collection'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
