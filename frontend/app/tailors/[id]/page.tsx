'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Scissors,
  Star,
  Users,
} from 'lucide-react';
import { fetchTailors, TailorItem } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

export default function TailorDetailPage() {
  const params = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const [tailor, setTailor] = useState<TailorItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTailor = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchTailors();
      const found = list.find((item) => item.id === params.id) || null;
      setTailor(found);
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [params.id, t.network.backendUnavailable]);

  useEffect(() => {
    loadTailor();
  }, [loadTailor]);

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <Link
          href="/tailors"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tejstitch-wine hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.nav.tailors}
        </Link>

        {loading ? (
          <LoadingSkeletonGrid count={2} />
        ) : error ? (
          <ErrorStateCard
            title={locale === 'te' ? 'టైలర్ వివరాలు లోడ్ కాలేదు' : 'Unable to load tailor profile'}
            message={error}
            onRetry={loadTailor}
            retryLabel={t.network.retry}
          />
        ) : !tailor ? (
          <EmptyStateCard
            title={locale === 'te' ? 'టైలర్ కనుగొనబడలేదు' : 'Tailor profile not found'}
            body={
              locale === 'te'
                ? 'ఈ టైలర్ ప్రొఫైల్ అందుబాటులో లేదు.'
                : 'This tailor profile could not be found in the verified directory.'
            }
          />
        ) : (
          <>
            {/* Profile Hero */}
            <Card className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center handloom-surface border-tejstitch-gold/40">
              <div className="md:col-span-4 h-72 rounded-2xl overflow-hidden bg-tejstitch-beige border border-white shadow-sm">
                <SafeImage
                  src={tailor.avatar_url || tailor.portfolio_images?.[0]}
                  alt={tailor.display_name}
                  priority
                  className="w-full h-full object-top"
                />
              </div>

              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {tailor.verification_status === 'verified' && (
                    <Badge variant="deepgreen">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.tailorsPage.verifiedBadge}
                    </Badge>
                  )}
                  {tailor.shg_name && (
                    <Badge variant="gold">
                      <Users className="w-3.5 h-3.5" />
                      {locale === 'te' && tailor.shg_name_te ? tailor.shg_name_te : tailor.shg_name}
                    </Badge>
                  )}
                </div>

                <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
                  {locale === 'te' && tailor.display_name_te ? tailor.display_name_te : tailor.display_name}
                </h1>

                <p className="text-sm text-stone-600 flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-tejstitch-terracotta" />
                    {tailor.service_area}, {tailor.city}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-tejstitch-charcoal">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    {Number(tailor.rating_avg || 0).toFixed(1)} ({tailor.reviews_count})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-4 h-4 text-tejstitch-burgundy" />
                    {tailor.average_turnaround_days} {t.tailorsPage.days}
                  </span>
                </p>

                <p className="text-base text-stone-700 leading-relaxed">
                  {locale === 'te' && tailor.bio_te ? tailor.bio_te : tailor.bio}
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link href={`/studios?tab=blouse&tailor=${tailor.id}`}>
                    <Button variant="primary" size="lg">
                      <Scissors className="w-5 h-5" />
                      {locale === 'te' ? 'బ్లౌజ్ / డ్రెస్ డిజైన్ పంపండి' : 'Design Blouse / Outfit with Tailor'}
                    </Button>
                  </Link>
                  <Link href="/dashboard">
                    <Button variant="outline" size="lg">
                      {locale === 'te' ? 'డాష్‌బోర్డ్‌లో ఆర్డర్ చేయండి' : 'Order via Dashboard'}
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* Services & Pricing */}
            <section className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'కుట్టు సేవలు & ధరలు' : 'Services & Transparent Pricing'}
              </h2>
              {tailor.services.length === 0 ? (
                <EmptyStateCard
                  title={locale === 'te' ? 'సేవల జాబితా ఇంకా లేదు' : 'No individual services listed yet'}
                  body={
                    locale === 'te'
                      ? `ప్రారంభ ధర ₹${tailor.starting_price_inr}.`
                      : `Base tailoring starts at ₹${tailor.starting_price_inr}.`
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tailor.services.map((svc) => (
                    <Card key={svc.id} className="p-5 flex items-center justify-between gap-4 bg-white">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-tejstitch-burgundy">
                          {locale === 'te' && svc.category_name_te ? svc.category_name_te : svc.category_name}
                        </p>
                        <h3 className="font-bold text-base text-tejstitch-charcoal">
                          {locale === 'te' && svc.title_te ? svc.title_te : svc.title}
                        </h3>
                        <p className="text-xs text-stone-500">
                          {t.tailorsPage.turnaround}: {svc.estimated_days} {t.tailorsPage.days}
                        </p>
                      </div>
                      <span className="text-lg font-bold text-tejstitch-wine shrink-0">₹{svc.price_inr}</span>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Portfolio Gallery */}
            {tailor.portfolio_images && tailor.portfolio_images.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'వర్క్ పోర్ట్‌ఫోలియో' : 'Work Portfolio'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tailor.portfolio_images.map((img, idx) => (
                    <div key={idx} className="h-64 rounded-2xl overflow-hidden border border-tejstitch-beige bg-white">
                      <SafeImage src={img} alt={`${tailor.display_name} work ${idx + 1}`} className="w-full h-full" />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Honest Reviews Aggregate Summary */}
            <section className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'కస్టమర్ రేటింగ్ సారాంశం' : 'Verified Rating Summary'}
              </h2>
              <Card className="p-6 bg-white flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-tejstitch-wine shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-sm text-tejstitch-charcoal">
                    {locale === 'te'
                      ? `${Number(tailor.rating_avg || 0).toFixed(1)}★ రేటింగ్ (${tailor.reviews_count} రివ్యూలు • ${tailor.completed_orders_count} పూర్తి చేసిన ఆర్డర్లు)`
                      : `${Number(tailor.rating_avg || 0).toFixed(1)}★ aggregate rating across ${tailor.reviews_count} recorded reviews (${tailor.completed_orders_count} completed orders)`}
                  </p>
                  <p className="text-xs text-stone-600">
                    {locale === 'te'
                      ? 'విడివిడి కస్టమర్ వ్యాఖ్యలు త్వరలో ప్రదర్శించబడతాయి. అన్ని సంఖ్యలు నేరుగా సర్వర్ నుండి వస్తాయి.'
                      : 'Metrics reflect real verified records on TEJSTITCH; detailed written review threads appear once customers submit written feedback.'}
                  </p>
                </div>
              </Card>
            </section>
          </>
        )}
      </div>
    </PublicShell>
  );
}
