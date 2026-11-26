'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';

export default function TermsPage() {
  const { locale } = useI18n();

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {locale === 'te' ? 'నిబంధనలు & షరతులు' : 'Terms & Conditions'}
        </h1>
        <Card className="p-6 sm:p-8 space-y-5 bg-white text-sm sm:text-base text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '1. మార్కెట్‌ప్లేస్ పాత్ర' : '1. Marketplace Role'}
            </h2>
            <p>
              {locale === 'te'
                ? 'ఆంధ్రప్రదేశ్‌లోని గుంటూరు నుండి ప్రారంభించి TEJSTITCH కస్టమర్లను స్వతంత్ర ధృవీకరించబడిన టైలర్లు, స్వయం సహాయక సంఘాలు (SHGలు), బొటిక్ భాగస్వాములు మరియు డెలివరీ భాగస్వాములతో అనుసంధానిస్తుంది.'
                : 'TEJSTITCH connects customers with independent verified tailors, Self-Help Groups (SHGs), boutique partners, and delivery agents starting in Guntur, Andhra Pradesh.'}
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '2. కస్టమ్ కుట్టు & ఆల్టరేషన్లు' : '2. Custom Stitching & Alterations'}
            </h2>
            <p>
              {locale === 'te'
                ? 'కుట్టు ప్రారంభించే ముందు మీరు ధృవీకరించిన కొలతల ప్రకారం కస్టమ్ దుస్తులు కుట్టబడతాయి. డెలివరీ తర్వాత అర్హమైన సేవలకు చిన్న ఆల్టరేషన్ అభ్యర్థనలు అందుబాటులో ఉంటాయి.'
                : 'Custom-stitched garments are tailored to the measurements you confirm before stitching begins. Minor alteration requests are supported within the eligible post-delivery window defined per service.'}
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '3. రద్దు & రీఫండ్ విధానం' : '3. Cancellations & Refunds'}
            </h2>
            <p>
              {locale === 'te'
                ? 'కటింగ్ లేదా కుట్టు ప్రారంభం కాకముందు ఆర్డర్లను రద్దు చేయవచ్చు. కుట్టు ప్రారంభమైన తర్వాత ఆర్డర్ స్థితి విధానం ప్రకారం రద్దు మరియు రీఫండ్ అర్హత వర్తిస్తుంది.'
                : 'Orders may be cancelled prior to cutting/stitching start. Once tailoring has begun, cancellation and refund eligibility follow the order status policy enforced by the backend platform.'}
            </p>
          </section>
        </Card>
      </div>
    </PublicShell>
  );
}
