'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, MapPin, Scissors, Star, Users } from 'lucide-react';
import { TailorItem } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';

export function TailorCard({ tailor }: { tailor: TailorItem }) {
  const { t, locale } = useI18n();
  const displayName = locale === 'te' && tailor.display_name_te ? tailor.display_name_te : tailor.display_name;
  const bio = locale === 'te' && tailor.bio_te ? tailor.bio_te : tailor.bio;
  const previewImage = tailor.portfolio_images?.[0] || tailor.avatar_url;

  const availabilityLabel =
    tailor.availability === 'available'
      ? t.tailorsPage.availableOnly
      : tailor.availability === 'busy'
        ? locale === 'te'
          ? 'బిజీగా ఉన్నారు'
          : 'Busy'
        : locale === 'te'
          ? 'ప్రస్తుతం అందుబాటులో లేరు'
          : 'Offline';

  return (
    <Card className="overflow-hidden flex flex-col justify-between bg-white border-tejstitch-beige hover:border-tejstitch-gold hover:shadow-fashion-lg transition-all">
      <div>
        <div className="relative h-52 bg-tejstitch-beige overflow-hidden">
          <SafeImage src={previewImage} alt={displayName} priority className="w-full h-full object-top" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {tailor.verification_status === 'verified' && (
              <Badge variant="deepgreen">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.tailorsPage.verifiedBadge}
              </Badge>
            )}
            {tailor.shg_name && (
              <Badge variant="wine">
                <Users className="w-3.5 h-3.5" />
                {t.tailorsPage.shgBadge}
              </Badge>
            )}
          </div>
          <div className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-tejstitch-wine flex items-center gap-1 shadow-sm">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{Number(tailor.rating_avg || 0).toFixed(1)}</span>
            <span className="text-stone-500 font-normal">({tailor.reviews_count})</span>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <h3 className="font-editorial text-xl font-bold text-tejstitch-charcoal">{displayName}</h3>
            <p className="text-xs text-stone-600 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-tejstitch-burgundy shrink-0" />
              <span>
                {tailor.service_area.toLowerCase().includes(tailor.city.toLowerCase())
                  ? tailor.service_area
                  : `${tailor.service_area}, ${tailor.city}`}
              </span>
            </p>
          </div>

          {bio && <p className="text-sm text-stone-600 line-clamp-2">{bio}</p>}

          <div className="flex flex-wrap gap-1.5">
            {(tailor.specialties || []).slice(0, 3).map((spec) => (
              <Badge key={spec} variant="beige">
                {spec}
              </Badge>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-tejstitch-beige/70 text-xs">
            <div>
              <span className="text-stone-500 block">{t.tailorsPage.startingFrom}</span>
              <span className="text-base font-bold text-tejstitch-wine">₹{tailor.starting_price_inr}</span>
            </div>
            <div>
              <span className="text-stone-500 block">{t.tailorsPage.turnaround}</span>
              <span className="font-semibold text-tejstitch-charcoal inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-tejstitch-burgundy" />
                {tailor.average_turnaround_days} {t.tailorsPage.days}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 space-y-2.5">
        <div className="text-xs font-semibold text-stone-600">
          {t.tailorsPage.availabilityFilter}:{' '}
          <span className={tailor.availability === 'available' ? 'text-emerald-700' : 'text-amber-700'}>
            {availabilityLabel}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/tailors/${tailor.id}`} className="flex-1">
            <Button variant="primary" size="sm" className="w-full whitespace-nowrap">
              {t.tailorsPage.viewProfile}
            </Button>
          </Link>
          <Link href={`/studios?tab=blouse&tailor=${tailor.id}`} className="shrink-0">
            <Button variant="outline" size="sm" className="whitespace-nowrap">
              <Scissors className="w-3.5 h-3.5" />
              {locale === 'te' ? 'డిజైన్' : 'Studio'}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
