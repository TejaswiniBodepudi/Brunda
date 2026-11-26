'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FabricExplorer } from '@/components/studios/FabricExplorer';

function FabricsContent() {
  const searchParams = useSearchParams();
  const { locale } = useI18n();
  const initialRegion = searchParams.get('region') || '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="rounded-3xl handloom-surface border border-tejstitch-gold/40 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="gold">
            <Sparkles className="w-3.5 h-3.5" />
            {locale === 'te' ? 'ఆంధ్రప్రదేశ్ నేత & ఫ్యాబ్రిక్స్' : 'Andhra Pradesh Weaves & Indian Textiles'}
          </Badge>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {locale === 'te' ? 'ఫ్యాబ్రిక్ & టెక్స్చర్ ఎక్స్‌ప్లోరర్' : 'Indian Fabric & Weave Explorer'}
          </h1>
          <p className="text-sm sm:text-base text-stone-700">
            {locale === 'te'
              ? 'మంగళగిరి, ఉప్పాడ, గద్వాల్, వెంకటగిరి మరియు కలంకారీ నేతలను అన్వేషించి బొటిక్ విక్రేతల అసలైన వస్త్రాలను ఆర్డర్ చేయండి.'
              : 'Compare Mangalagiri cotton, Uppada silk jamdani, Gadwal kuttu, Venkatagiri cotton, and Kalamkari weaves — alongside real local boutique stock and pricing.'}
          </p>
        </div>

        <Link href="/studios?tab=blouse" className="shrink-0">
          <Button variant="primary">
            {locale === 'te' ? 'బ్లౌజ్ డిజైన్ స్టూడియో' : 'Open Blouse Studio'}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      <FabricExplorer initialRegion={initialRegion} />
    </div>
  );
}

export default function FabricsPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-stone-500">Loading Fabrics...</div>}>
        <FabricsContent />
      </Suspense>
    </PublicShell>
  );
}
