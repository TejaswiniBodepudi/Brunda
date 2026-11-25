'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';

const FAQS = [
  {
    qEn: 'How do I give my measurements if I do not know how to measure myself?',
    qTe: 'నాకు కొలతలు తీయడం తెలియకపోతే ఎలా ఇవ్వాలి?',
    aEn: 'You can use a well-fitting sample blouse or kurti, follow our step-by-step chart, or request home measurement assistance in supported Guntur neighbourhoods.',
    aTe: 'మీకు బాగా సరిపోయే పాత బ్లౌజ్ లేదా కుర్తీని కొలతకు ఇవ్వవచ్చు, లేదా గుంటూరులో ఇంటి వద్ద కొలత సహాయం కోరవచ్చు.',
  },
  {
    qEn: 'Are all tailors on TEJSTITCH verified?',
    qTe: 'TEJSTITCH లోని టైలర్లు అందరూ ధృవీకరించబడినవారా?',
    aEn: 'Yes. Tailors and Self-Help Group (SHG) members undergo identity and stitching sample verification before appearing as Verified Tailors.',
    aTe: 'అవును. టైలర్లు మరియు SHG సభ్యుల గుర్తింపు మరియు కుట్టు నాణ్యతను పరిశీలించిన తర్వాతే ధృవీకరిస్తాము.',
  },
  {
    qEn: 'What if my stitched outfit needs a minor alteration?',
    qTe: 'కుట్టిన తర్వాత చిన్న మార్పులు (ఆల్టరేషన్) అవసరమైతే ఏమి చేయాలి?',
    aEn: 'You can request an alteration through your dashboard after delivery when eligible, and our partner will adjust the fit.',
    aTe: 'డెలివరీ తర్వాత అవసరమైతే మీ డ్యాష్‌బోర్డ్ నుండి ఆల్టరేషన్ రిక్వెస్ట్ చేయవచ్చు.',
  },
  {
    qEn: 'Can home-based women tailors and SHGs use TEJSTITCH in Telugu?',
    qTe: 'ఇంటి వద్ద కుట్టే మహిళా టైలర్లు మరియు SHG సభ్యులు తెలుగులో వాడవచ్చా?',
    aEn: 'Yes! TEJSTITCH is built Telugu-first with large buttons for New Orders, My Work, My Earnings, My Profile, and Help.',
    aTe: 'అవును! కొత్త ఆర్డర్లు, నా పని, నా ఆదాయం, నా ప్రొఫైల్, మరియు సహాయం అనే పెద్ద తెలుగు బటన్లతో సులభంగా వాడవచ్చు.',
  },
];

export default function FAQPage() {
  const { locale } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <PublicShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="space-y-2">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'తరచుగా అడిగే ప్రశ్నలు (FAQs)' : 'Frequently Asked Questions'}
          </h1>
          <p className="text-sm sm:text-base text-stone-600">
            {locale === 'te'
              ? 'ఆర్డర్లు, కొలతలు మరియు టైలర్ల గురించి సాధారణ సందేహాలకు సమాధానాలు.'
              : 'Clear answers about measurements, verified tailors, pricing, and alterations.'}
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <Card key={idx} className="overflow-hidden bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full min-h-[56px] p-5 text-left flex items-center justify-between gap-4 font-bold text-tejstitch-charcoal hover:bg-tejstitch-cream/50"
                >
                  <span>{locale === 'te' ? item.qTe : item.qEn}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-tejstitch-wine shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm sm:text-base text-stone-600 leading-relaxed border-t border-tejstitch-beige/60 pt-3">
                    {locale === 'te' ? item.aTe : item.aEn}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </PublicShell>
  );
}
