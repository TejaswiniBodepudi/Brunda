'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Ruler, Scissors, Sparkles, Truck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function HowItWorksPage() {
  const { locale } = useI18n();

  const customerSteps = [
    {
      icon: Scissors,
      titleEn: '1. Select Garment & Tailor',
      titleTe: '1. దుస్తుల రకం & టైలర్‌ను ఎంచుకోండి',
      descEn: 'Pick saree blouse, kurti, bridal lehenga, or alterations and compare transparent prices in Guntur.',
      descTe: 'బ్లౌజ్, కుర్తీ, లెహంగా లేదా ఆల్టరేషన్ ఎంచుకుని గుంటూరులోని టైలర్ల ధరలను పోల్చండి.',
    },
    {
      icon: Ruler,
      titleEn: '2. Share Measurements Safely',
      titleTe: '2. సురక్షితంగా కొలతలు ఇవ్వండి',
      descEn: 'Enter measurements using our guided chart, send a well-fitting sample garment, or request home assistance.',
      descTe: 'గైడెడ్ చార్ట్ ద్వారా కొలతలు ఇవ్వండి, పాత కొలత బట్ట పంపండి లేదా ఇంటి వద్ద సహాయం కోరండి.',
    },
    {
      icon: Sparkles,
      titleEn: '3. Track Every Stitching Step',
      titleTe: '3. కుట్టు ప్రతి దశను ట్రాక్ చేయండి',
      descEn: 'Follow real-time progress from tailor acceptance and stitching to quality inspection.',
      descTe: 'టైలర్ అంగీకారం నుండి కుట్టు పూర్తయ్యే వరకు స్పష్టమైన అప్‌డేట్‌లను చూడండి.',
    },
    {
      icon: Truck,
      titleEn: '4. OTP-Verified Doorstep Delivery',
      titleTe: '4. OTP భద్రతతో ఇంటి వద్దకు డెలివరీ',
      descEn: 'Delivered to your doorstep with alteration support if any minor fit adjustment is needed.',
      descTe: 'మీ ఇంటి వద్దకే డెలివరీ, చిన్న మార్పులు అవసరమైతే ఆల్టరేషన్ సదుపాయం.',
    },
  ];

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'TEJSTITCH ఎలా పనిచేస్తుంది' : 'How TEJSTITCH Works'}
          </h1>
          <p className="text-base text-stone-700">
            {locale === 'te'
              ? 'సాంకేతిక పరిజ్ఞానం అవసరం లేకుండా ప్రతి ఒక్కరూ సులభంగా ఉపయోగించేలా రూపొందించబడింది.'
              : 'Designed so anyone can order custom tailoring or manage stitching work in just a few taps.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {customerSteps.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.titleEn} className="p-7 space-y-3 bg-white">
                <span className="inline-flex h-12 w-12 rounded-2xl bg-tejstitch-wine text-white items-center justify-center">
                  <Icon className="w-6 h-6" />
                </span>
                <h2 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
                  {locale === 'te' ? step.titleTe : step.titleEn}
                </h2>
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                  {locale === 'te' ? step.descTe : step.descEn}
                </p>
              </Card>
            );
          })}
        </div>

        <Card className="p-8 bg-tejstitch-wine text-white border-none space-y-4">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
            {locale === 'te' ? 'టైలర్ల కోసం 5 సులభమైన బటన్లు' : 'Built Simple for Women Tailors & SHGs'}
          </h2>
          <p className="text-sm sm:text-base text-tejstitch-cream/90">
            {locale === 'te'
              ? 'లాగిన్ అయిన వెంటనే కొత్త ఆర్డర్లు, నా పని, నా ఆదాయం, నా ప్రొఫైల్, మరియు సహాయం అనే 5 పెద్ద తెలుగు బటన్లు కనిపిస్తాయి.'
              : 'Tailors see five large bilingual tiles immediately after sign-in: New Orders, My Work, My Earnings, My Profile, and Help.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/tailors">
              <Button className="bg-white text-tejstitch-wine hover:bg-tejstitch-cream">
                <CheckCircle2 className="w-4 h-4" />
                {locale === 'te' ? 'టైలర్లను కనుగొనండి' : 'Find a Tailor'}
              </Button>
            </Link>
            <Link href="/register?role=tailor">
              <Button variant="outline" className="border-tejstitch-rose text-white bg-transparent hover:bg-tejstitch-burgundy">
                {locale === 'te' ? 'టైలర్‌గా చేరండి' : 'Join as a Tailor'}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
