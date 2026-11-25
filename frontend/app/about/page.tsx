'use client';

import React from 'react';
import Link from 'next/link';
import { HeartHandshake, MapPin, Scissors, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';

export default function AboutPage() {
  const { locale } = useI18n();

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-tejstitch-burgundy">
              {locale === 'te' ? 'మా కథ • గుంటూరు, ఆంధ్రప్రదేశ్' : 'Our Mission • Guntur, Andhra Pradesh'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-tejstitch-wine leading-tight">
              {locale === 'te'
                ? 'ప్రతి మహిళా టైలర్‌కు గౌరవప్రదమైన ఉపాధి, ప్రతి కస్టమర్‌కు ఖచ్చితమైన ఫిట్.'
                : 'Dignified livelihoods for women tailors, effortless custom tailoring for every home.'}
            </h1>
            <p className="text-base sm:text-lg text-stone-700 leading-relaxed">
              {locale === 'te'
                ? 'TEJSTITCH గుంటూరు నుండి ప్రారంభమై భారతదేశం అంతటా విస్తరించే ఆధునిక భారతీయ టైలరింగ్ మరియు ఫ్యాషన్ మార్కెట్‌ప్లేస్. ఇంటి నుండి పనిచేసే మహిళా టైలర్లు, స్వయం సహాయక సంఘాలు (SHGలు), మరియు స్థానిక బొటిక్‌లను వినియోగదారులతో నేరుగా కలుపుతున్నాము.'
                : 'Starting in Guntur, Andhra Pradesh, TEJSTITCH connects households with verified home-based women tailors, Self-Help Groups (SHGs), local handloom boutiques, and reliable doorstep delivery partners.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/tailors">
                <Button variant="primary">
                  <Scissors className="w-4 h-4" />
                  {locale === 'te' ? 'టైలర్లను చూడండి' : 'Explore Verified Tailors'}
                </Button>
              </Link>
              <Link href="/partners">
                <Button variant="outline">
                  {locale === 'te' ? 'పార్టనర్‌గా చేరండి' : 'Partner With Us'}
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 h-80 rounded-3xl overflow-hidden border-2 border-white shadow-fashion-lg bg-tejstitch-beige">
            <SafeImage
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80"
              alt="Indian silk textile craftsmanship"
              priority
              className="w-full h-full"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 space-y-3 bg-white">
            <HeartHandshake className="w-7 h-7 text-tejstitch-wine" />
            <h2 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
              {locale === 'te' ? 'మహిళల నేతృత్వంలో' : 'Women-First Ecosystem'}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {locale === 'te'
                ? 'సులభమైన తెలుగు స్క్రీన్‌లతో సాంకేతిక పరిజ్ఞానం తక్కువగా ఉన్న టైలర్లు కూడా ఆర్డర్లను సులభంగా నిర్వహించగలరు.'
                : 'Simple Telugu and English tools built for women tailors and SHG clusters with zero technical barriers.'}
            </p>
          </Card>
          <Card className="p-6 space-y-3 bg-white">
            <ShieldCheck className="w-7 h-7 text-tejstitch-wine" />
            <h2 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
              {locale === 'te' ? 'నమ్మకం & గోప్యత' : 'Verified Quality & Privacy'}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {locale === 'te'
                ? 'కస్టమర్ కొలతలు మరియు ఫోటోలు ఖచ్చితమైన భద్రతా నియమాలతో రక్షించబడతాయి.'
                : 'Every partner goes through verification, and customer measurements and photos are strictly access-controlled.'}
            </p>
          </Card>
          <Card className="p-6 space-y-3 bg-white">
            <MapPin className="w-7 h-7 text-tejstitch-wine" />
            <h2 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
              {locale === 'te' ? 'గుంటూరు నుండి భారత్ అంతటా' : 'Local Roots, Pan-India Vision'}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {locale === 'te'
                ? 'బ్రోడిపేట, అరండల్‌పేట, లక్ష్మీపురం నుండి ప్రారంభించి త్వరలో మరిన్ని నగరాలకు విస్తరిస్తున్నాము.'
                : 'Launching neighbourhood by neighbourhood across Guntur before expanding to cities across Andhra Pradesh and India.'}
            </p>
          </Card>
        </section>
      </div>
    </PublicShell>
  );
}
