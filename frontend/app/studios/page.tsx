'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Layers, Palette, Scissors, Sparkles } from 'lucide-react';
import { CatalogFacets, fetchCatalogFacets, fetchTailors, TailorItem } from '@/lib/api/catalog';
import {
  AddressItem,
  fetchAddresses,
  fetchMeasurementProfiles,
  MeasurementProfileItem,
} from '@/lib/api/dashboards';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Badge } from '@/components/ui/Badge';
import { BlouseDesignStudio } from '@/components/studios/BlouseDesignStudio';
import { OutfitCustomizationStudio } from '@/components/studios/OutfitCustomizationStudio';
import { FabricExplorer } from '@/components/studios/FabricExplorer';

type StudioTab = 'blouse' | 'outfit' | 'fabrics';

function StudiosContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { locale } = useI18n();

  const initialTabParam = searchParams.get('tab');
  const initialTab: StudioTab =
    initialTabParam === 'outfit' || initialTabParam === 'fabrics' ? initialTabParam : 'blouse';
  const preselectedTailor = searchParams.get('tailor') || '';
  const preselectedFabric = searchParams.get('fabric') || '';
  const preselectedGarment = searchParams.get('garment') || '';
  const initialRegion = searchParams.get('region') || '';

  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [tailors, setTailors] = useState<TailorItem[]>([]);
  const [facets, setFacets] = useState<CatalogFacets | null>(null);
  const [measurements, setMeasurements] = useState<MeasurementProfileItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);

  const loadUserContext = useCallback(async () => {
    if (!user || user.role !== 'customer') return;
    try {
      const [mps, addrs] = await Promise.all([fetchMeasurementProfiles(), fetchAddresses()]);
      setMeasurements(mps);
      setAddresses(addrs);
    } catch {
      // Optional context for signed-in customers
    }
  }, [user]);

  useEffect(() => {
    fetchTailors()
      .then(setTailors)
      .catch(() => setTailors([]));
    fetchCatalogFacets()
      .then(setFacets)
      .catch(() => setFacets(null));
  }, []);

  useEffect(() => {
    loadUserContext();
  }, [loadUserContext]);

  const tabs = [
    {
      id: 'blouse' as const,
      icon: Scissors,
      en: 'Blouse Design Studio',
      te: 'బ్లౌజ్ డిజైన్ స్టూడియో',
      subEn: 'Neck, sleeve, back, maggam work & blueprint',
      subTe: 'నెక్, స్లీవ్, బ్యాక్ & మగ్గం డిజైన్',
    },
    {
      id: 'outfit' as const,
      icon: Layers,
      en: 'Outfit Customization',
      te: 'పూర్తి వస్త్ర డిజైన్',
      subEn: 'Kurtis, Langa Voni, Lehengas & Men’s Kurtas',
      subTe: 'కుర్తీ, లంగా వోణీ, లెహంగా & కుర్తాలు',
    },
    {
      id: 'fabrics' as const,
      icon: Palette,
      en: 'Fabric & Weave Explorer',
      te: 'ఫ్యాబ్రిక్ & నేత గైడ్',
      subEn: 'Mangalagiri, Uppada, Kalamkari & Swatches',
      subTe: 'మంగళగిరి, ఉప్పాడ, కలంకారీ & రంగులు',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Studio Banner */}
      <div className="rounded-3xl handloom-surface border border-tejstitch-gold/40 p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="gold">
            <Sparkles className="w-3.5 h-3.5" />
            {locale === 'te' ? 'భారతీయ టైలరింగ్ స్టూడియో' : 'Indian Tailoring & Textile Studio'}
          </Badge>
          <Badge variant="deepgreen">
            {locale === 'te' ? 'ధృవీకరించబడిన గుంటూరు టైలర్లకు పంపబడుతుంది' : 'Direct to Verified Local Tailors'}
          </Badge>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
            {locale === 'te'
              ? 'మీ బ్లౌజ్ & సంప్రదాయ దుస్తులను మీరే డిజైన్ చేసుకోండి'
              : 'Design Your Custom Blouse & Indian Outfit'}
          </h1>
          <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
            {locale === 'te'
              ? 'నెక్, స్లీవ్స్, బ్యాక్ డిజైన్ మరియు మగ్గం వర్క్ ఎంచుకొని నేరుగా ధృవీకరించబడిన గుంటూరు లేదా ఆంధ్రప్రదేశ్ టైలర్ నుండి ధర అంచనా పొందండి.'
              : 'Choose traditional cuts, regional fabrics, and hand-embroidery preferences, attach measurements or inspiration photos, and send directly to a verified tailor for quotation.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  active
                    ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-fashion'
                    : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                }`}
              >
                <span
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-white/15 text-tejstitch-goldLight' : 'bg-tejstitch-ivory text-tejstitch-wine'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-sm">{locale === 'te' ? tab.te : tab.en}</p>
                  <p className={`text-xs mt-0.5 ${active ? 'text-tejstitch-cream/85' : 'text-stone-500'}`}>
                    {locale === 'te' ? tab.subTe : tab.subEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'blouse' && (
        <BlouseDesignStudio
          tailors={tailors}
          preselectedTailorId={preselectedTailor}
          preselectedFabric={preselectedFabric}
          sellerFabrics={facets?.fabrics || []}
          sellerColors={facets?.colors || []}
          measurements={measurements}
          addresses={addresses}
          onReloadUserContext={loadUserContext}
        />
      )}

      {activeTab === 'outfit' && (
        <OutfitCustomizationStudio
          tailors={tailors}
          preselectedTailorId={preselectedTailor}
          preselectedFabric={preselectedFabric}
          preselectedGarment={preselectedGarment}
          measurements={measurements}
          addresses={addresses}
          onReloadUserContext={loadUserContext}
        />
      )}

      {activeTab === 'fabrics' && <FabricExplorer initialRegion={initialRegion} />}
    </div>
  );
}

export default function StudiosPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-stone-500">Loading Craft Studio...</div>}>
        <StudiosContent />
      </Suspense>
    </PublicShell>
  );
}
