'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';

export default function PrivacyPolicyPage() {
  const { locale } = useI18n();

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {locale === 'te' ? 'గోప్యతా విధానం' : 'Privacy Policy'}
        </h1>
        <Card className="p-6 sm:p-8 space-y-5 bg-white text-sm sm:text-base text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '1. కొలతలు & ఫోటోల భద్రత' : '1. Protection of Measurements & Photos'}
            </h2>
            <p>
              {locale === 'te'
                ? 'కస్టమర్ కొలతలు, ఫిట్ ప్రొఫైల్స్, చిరునామాలు మరియు అప్‌లోడ్ చేసిన డిజైన్ ఫోటోలు పూర్తిగా గోప్యంగా ఉంచబడతాయి. ఇవి ఎప్పుడూ పబ్లిక్‌గా కనిపించవు — మీకు, అధీకృత సపోర్ట్ బృందానికి మరియు మీ ఆర్డర్‌కు కేటాయించిన ధృవీకరించబడిన టైలర్‌కు మాత్రమే కనిపిస్తాయి.'
                : 'Customer body measurements, fit profiles, addresses, and uploaded reference garment photos are treated as private personal data. They are never publicly visible and are accessible only to you, authorized support administrators, and the verified tailor assigned to your order.'}
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '2. చెల్లింపుల భద్రత' : '2. Payment Security'}
            </h2>
            <p>
              {locale === 'te'
                ? 'TEJSTITCH ఎప్పుడూ క్రెడిట్/డెబిట్ కార్డ్ నంబర్లు లేదా UPI పిన్‌లను సేవ్ చేయదు. ఆన్‌లైన్ చెల్లింపులు సురక్షితమైన పేమెంట్ గేట్‌వే ద్వారా సర్వర్-సైడ్ ధృవీకరణ తర్వాత మాత్రమే పూర్తవుతాయి.'
                : 'TEJSTITCH never stores credit/debit card numbers or UPI PINs. Online payments are processed via verified payment gateway workflows only after server-side confirmation.'}
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">
              {locale === 'te' ? '3. భాగస్వామి ధృవీకరణ పత్రాలు' : '3. Partner Verification Documents'}
            </h2>
            <p>
              {locale === 'te'
                ? 'టైలర్లు, స్వయం సహాయక సంఘాలు (SHGలు), బొటిక్‌లు మరియు డెలివరీ భాగస్వాములు సమర్పించే ధృవీకరణ పత్రాలు ప్లాట్‌ఫారమ్ ధృవీకరణ సమీక్ష కోసం మాత్రమే సురక్షితంగా ఉపయోగించబడతాయి.'
                : 'Verification documents submitted by tailors, SHG clusters, boutiques, and delivery partners are restricted to platform verification review and audit logging.'}
            </p>
          </section>
        </Card>
      </div>
    </PublicShell>
  );
}
