'use client';

import React from 'react';
import Link from 'next/link';
import { Scissors, Store, Truck, Users } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function PartnersPage() {
  const { locale } = useI18n();

  const partnerTypes = [
    {
      icon: Scissors,
      role: 'tailor',
      titleEn: 'Home-Based Women Tailors & SHG Members',
      titleTe: 'మహిళా టైలర్లు & స్వయం సహాయక సంఘాలు (SHGs)',
      descEn:
        'Receive steady custom stitching orders in Telugu, manage your own schedule, and earn dignified income.',
      descTe: 'తెలుగులో సులభమైన ఆర్డర్లు, మీ సమయానుకూల పని మరియు స్పష్టమైన ఆదాయం.',
    },
    {
      icon: Store,
      role: 'boutique',
      titleEn: 'Boutiques & Handloom Stores',
      titleTe: 'బొటిక్‌లు & హ్యాండ్లూమ్ స్టోర్లు',
      descEn:
        'Showcase Mangalagiri cottons, bridal blouses, and ready-to-wear ensembles to shoppers in Guntur & beyond.',
      descTe: 'మీ చీరలు, కుర్తీలు మరియు ఫ్యాబ్రిక్‌లను ఆన్‌లైన్‌లో ఎక్కువ మంది కస్టమర్లకు అందించండి.',
    },
    {
      icon: Truck,
      role: 'delivery_agent',
      titleEn: 'Local Delivery Partners',
      titleTe: 'స్థానిక డెలివరీ పార్టనర్లు',
      descEn:
        'Pick up fabrics and deliver finished outfits safely within Guntur neighbourhoods with OTP confirmation.',
      descTe: 'గుంటూరు ప్రాంతాలలో OTP భద్రతతో సురక్షిత పికప్ మరియు డెలివరీ చేయండి.',
    },
  ];

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'TEJSTITCH పార్టనర్‌గా చేరండి' : 'Become a TEJSTITCH Partner'}
          </h1>
          <p className="text-base text-stone-700">
            {locale === 'te'
              ? 'గుంటూరు మరియు ఆంధ్రప్రదేశ్ అంతటా మహిళా టైలర్లు, SHGలు, బొటిక్‌లు మరియు డెలివరీ పార్టనర్లతో కలిసి పని చేస్తున్నాము.'
              : 'Join our Guntur launch network of women tailors, SHG clusters, boutiques, and local delivery partners.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {partnerTypes.map((p) => {
            const Icon = p.icon;
            return (
              <Card key={p.role} className="p-7 flex flex-col justify-between space-y-6 bg-white">
                <div className="space-y-3">
                  <span className="inline-flex h-12 w-12 rounded-2xl bg-tejstitch-wine text-white items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </span>
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
                    {locale === 'te' ? p.titleTe : p.titleEn}
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {locale === 'te' ? p.descTe : p.descEn}
                  </p>
                </div>
                <Link href={`/register?role=${p.role}`}>
                  <Button className="w-full" variant="primary">
                    {locale === 'te' ? 'ఇప్పుడే నమోదు చేయండి' : 'Register Now'}
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>

        <Card className="p-7 bg-tejstitch-beige/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Users className="w-6 h-6 text-tejstitch-wine shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-base text-tejstitch-charcoal">
                {locale === 'te'
                  ? 'SHG సమూహ నమోదు సహాయం కావాలా?'
                  : 'Need assisted onboarding for an SHG group?'}
              </h3>
              <p className="text-sm text-stone-700">
                {locale === 'te'
                  ? 'గుంటూరులోని మా సపోర్ట్ టీమ్ మీ SHG సభ్యులకు శిక్షణ & రిజిస్ట్రేషన్‌లో సహాయం చేస్తుంది.'
                  : 'Our Guntur onboarding coordinators assist SHG leaders with training and verification.'}
              </p>
            </div>
          </div>
          <Link href="/contact" className="shrink-0">
            <Button variant="outline">{locale === 'te' ? 'సహాయం కోరండి' : 'Contact Team'}</Button>
          </Link>
        </Card>
      </div>
    </PublicShell>
  );
}
