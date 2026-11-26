'use client';

import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { TailorItem } from '@/lib/api/catalog';
import {
  AddressItem,
  MeasurementProfileItem,
  OrderRecord,
} from '@/lib/api/dashboards';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  formatStudioOrderConfirmation,
  INDIAN_COLOUR_SWATCHES,
  INDIAN_FABRIC_TYPES,
  StudioFulfillmentPanel,
} from './StudioShared';

const GARMENT_OPTIONS = [
  {
    id: 'kurti-set',
    en: 'Kurti & Palazzo / Pant Set',
    te: 'కుర్తీ & ప్యాంట్ / పలాజ్జో సెట్',
    img: '/images/indian/cat-kurtis.jpg',
    silhouettes: ['Straight A-Line', 'Anarkali Flared', 'Side-Slit Ethnic', 'Angrakha Wrap'],
    bottoms: ['Straight Pant', 'Comfort Palazzo', 'Cotton Churidar', 'Top Only'],
  },
  {
    id: 'salwar-suit',
    en: 'Salwar Suit & Dupatta',
    te: 'సల్వార్ సూట్ & దుపట్టా',
    img: '/images/indian/cat-kurtis.jpg',
    silhouettes: ['Classic Kameez', 'Punjabi Straight Cut', 'Frock Style'],
    bottoms: ['Pleated Patiala', 'Semi-Patiala', 'Afghani Salwar', 'Churidar'],
  },
  {
    id: 'half-saree',
    en: 'Half Saree (Langa Voni)',
    te: 'హాఫ్ శారీ (లంగా వోణీ)',
    img: '/images/indian/cat-half-sarees.jpg',
    silhouettes: ['Box-Pleated Pattu Langa', 'Umbrella Flared Langa', 'Traditional Gathered'],
    bottoms: ['Matched Maggam Blouse', 'Voni Tassel Edging', 'Can-Can Petticoat Attached'],
  },
  {
    id: 'lehenga',
    en: 'Festive & Bridal Lehenga',
    te: 'పండుగ & బ్రైడల్ లెహంగా',
    img: '/images/indian/cat-lehengas.jpg',
    silhouettes: ['Kalidar 16-Panel', 'Flared Double Can-Can', 'Temple Zari Hemline'],
    bottoms: ['Custom Choli + Dupatta Pinning', 'Double Dupatta Drape Prep', 'Side Concealed Zip + Latkan'],
  },
  {
    id: 'kids-pattu',
    en: 'Kids Pattu Pavadai / Ethnic',
    te: 'పిల్లల పట్టు పావడా సెట్',
    img: '/images/indian/cat-half-sarees.jpg',
    silhouettes: ['Traditional Frill Pavadai', 'Umbrella Skirt & Jacket', 'Kurta & Dhoti Set'],
    bottoms: ['Soft Cotton Lining', 'Adjustable Shoulder Ties', 'Elasticated Waist'],
  },
  {
    id: 'mens-kurta',
    en: "Men's Kurta & Nehru Jacket",
    te: 'పురుషుల కుర్తా & నెహ్రూ జాకెట్',
    img: '/images/indian/cat-mens-ethnic.jpg',
    silhouettes: ['Straight Cotton Kurta', 'Mandarin Collar Pathani', 'Tailored Bandhgala Waistcoat'],
    bottoms: ['Drawstring Pyjama', 'Churidar', 'Bordered Dhoti / Pancha'],
  },
];

const NECK_PREFS = [
  { id: 'mandarin', en: 'Mandarin / Collar Neck', te: 'మాండరిన్ కాలర్' },
  { id: 'round-keyhole', en: 'Round with Potli Slit', te: 'పోట్లీ రౌండ్ నెక్' },
  { id: 'sweetheart', en: 'Sweetheart / V-Cut', te: 'V / స్వీట్‌హార్ట్ నెక్' },
  { id: 'boat', en: 'Boat Neck with Piping', te: 'బోట్ నెక్ పైపింగ్' },
];

const SLEEVE_PREFS = [
  { id: 'three-quarter', en: '3/4th Traditional Sleeve', te: '3/4 మోచేయి దాటి' },
  { id: 'elbow', en: 'Elbow Sleeve with Zari Cuff', te: 'మోచేయి జరీ అంచు' },
  { id: 'full-churidar', en: 'Full Churidar Sleeves', te: 'పొడవాటి చుడీదార్ స్లీవ్స్' },
  { id: 'short-or-sleeveless', en: 'Short / Sleeveless + Detached Pair', te: 'షార్ట్ / స్లీవ్‌లెస్' },
];

const OUTFIT_MEASUREMENT_FIELDS = [
  { key: 'bust', labelEn: 'Chest / Bust', labelTe: 'చెస్ట్', placeholder: '36' },
  { key: 'waist', labelEn: 'Waist', labelTe: 'నడుము', placeholder: '30' },
  { key: 'hip', labelEn: 'Hip Round', labelTe: 'హిప్', placeholder: '39' },
  { key: 'top_length', labelEn: 'Top / Kurta Length', labelTe: 'టాప్ పొడవు', placeholder: '42' },
  { key: 'bottom_length', labelEn: 'Bottom / Skirt Length', labelTe: 'బాటమ్ పొడవు', placeholder: '39' },
  { key: 'shoulder', labelEn: 'Shoulder', labelTe: 'భుజం', placeholder: '14.5' },
];

interface OutfitCustomizationStudioProps {
  tailors: TailorItem[];
  preselectedTailorId?: string;
  preselectedFabric?: string;
  preselectedGarment?: string;
  measurements: MeasurementProfileItem[];
  addresses: AddressItem[];
  onReloadUserContext: () => Promise<void>;
}

export function OutfitCustomizationStudio({
  tailors,
  preselectedTailorId,
  preselectedFabric,
  preselectedGarment,
  measurements,
  addresses,
  onReloadUserContext,
}: OutfitCustomizationStudioProps) {
  const { locale } = useI18n();

  const initialGarment =
    GARMENT_OPTIONS.find((g) => g.id === preselectedGarment) || GARMENT_OPTIONS[0];
  const [garmentId, setGarmentId] = useState(initialGarment.id);
  const [silhouette, setSilhouette] = useState(initialGarment.silhouettes[0]);
  const [bottomFinish, setBottomFinish] = useState(initialGarment.bottoms[0]);
  const [neckPref, setNeckPref] = useState(NECK_PREFS[0].id);
  const [sleevePref, setSleevePref] = useState(SLEEVE_PREFS[0].id);
  const [fabricId, setFabricId] = useState(preselectedFabric || INDIAN_FABRIC_TYPES[1].id);
  const [swatchId, setSwatchId] = useState(INDIAN_COLOUR_SWATCHES[2].id);
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  const selectedGarment = GARMENT_OPTIONS.find((g) => g.id === garmentId) || GARMENT_OPTIONS[0];
  const selectedNeck = NECK_PREFS.find((n) => n.id === neckPref) || NECK_PREFS[0];
  const selectedSleeve = SLEEVE_PREFS.find((s) => s.id === sleevePref) || SLEEVE_PREFS[0];
  const selectedFabric =
    INDIAN_FABRIC_TYPES.find((f) => f.id === fabricId) ||
    ({ id: fabricId, en: fabricId, te: fabricId });
  const selectedSwatch = INDIAN_COLOUR_SWATCHES.find((c) => c.id === swatchId) || INDIAN_COLOUR_SWATCHES[0];

  const handleGarmentChange = (nextId: string) => {
    const found = GARMENT_OPTIONS.find((g) => g.id === nextId) || GARMENT_OPTIONS[0];
    setGarmentId(nextId);
    setSilhouette(found.silhouettes[0]);
    setBottomFinish(found.bottoms[0]);
  };

  if (submittedOrder) {
    return formatStudioOrderConfirmation(submittedOrder, locale, () => setSubmittedOrder(null));
  }

  const summaryText = [
    `Outfit Customization Studio Spec:`,
    `• Garment Type: ${selectedGarment.en}`,
    `• Cut / Silhouette: ${silhouette}`,
    `• Bottom / Drape Finish: ${bottomFinish}`,
    `• Neckline: ${selectedNeck.en}`,
    `• Sleeves: ${selectedSleeve.en}`,
    `• Fabric: ${selectedFabric.en} (${selectedSwatch.nameEn})`,
  ].join('\n');

  const customizationSpec = {
    studio: 'outfit_customization_studio',
    garment_type: selectedGarment.en,
    silhouette,
    bottom_finish: bottomFinish,
    neckline: selectedNeck.en,
    sleeves: selectedSleeve.en,
    fabric: selectedFabric.en,
    color_name: selectedSwatch.nameEn,
    color_hex: selectedSwatch.hex,
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Style Card */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <Card className="overflow-hidden handloom-surface border-tejstitch-gold/40">
          <div className="h-64 bg-tejstitch-beige relative overflow-hidden">
            <SafeImage src={selectedGarment.img} alt={selectedGarment.en} priority className="w-full h-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-5">
              <div className="text-white">
                <Badge variant="gold" className="mb-2">
                  <Layers className="w-3.5 h-3.5" />
                  {locale === 'te' ? 'పూర్తి వస్త్ర డిజైన్' : 'Custom Ensemble Plan'}
                </Badge>
                <h3 className="font-editorial text-2xl font-bold">
                  {locale === 'te' ? selectedGarment.te : selectedGarment.en}
                </h3>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-white border border-tejstitch-beige">
                <span className="text-stone-500 block">{locale === 'te' ? 'కట్ శైలి' : 'Silhouette'}</span>
                <span className="font-bold text-tejstitch-charcoal mt-0.5 block">{silhouette}</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-tejstitch-beige">
                <span className="text-stone-500 block">{locale === 'te' ? 'బాటమ్ / ఫినిష్' : 'Bottom / Finish'}</span>
                <span className="font-bold text-tejstitch-charcoal mt-0.5 block">{bottomFinish}</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-tejstitch-beige">
                <span className="text-stone-500 block">{locale === 'te' ? 'నెక్‌లైన్' : 'Neckline'}</span>
                <span className="font-bold text-tejstitch-charcoal mt-0.5 block">
                  {locale === 'te' ? selectedNeck.te : selectedNeck.en}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-tejstitch-beige">
                <span className="text-stone-500 block">{locale === 'te' ? 'స్లీవ్స్' : 'Sleeves'}</span>
                <span className="font-bold text-tejstitch-charcoal mt-0.5 block">
                  {locale === 'te' ? selectedSleeve.te : selectedSleeve.en}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-tejstitch-beige flex items-center gap-3">
              <span
                className="h-7 w-7 rounded-full border border-stone-300 shrink-0"
                style={{ backgroundColor: selectedSwatch.hex }}
              />
              <div>
                <p className="font-bold text-tejstitch-wine">
                  {locale === 'te' ? selectedFabric.te : selectedFabric.en}
                </p>
                <p className="text-stone-500">
                  {locale === 'te' ? selectedSwatch.nameTe : selectedSwatch.nameEn}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Outfit Builder Controls */}
      <div className="lg:col-span-7">
        <Card className="p-6 bg-white space-y-6">
          {/* Garment Type */}
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-tejstitch-wine">
              {locale === 'te' ? 'వస్త్ర రకాన్ని ఎంచుకోండి' : 'Select Indian Garment Type'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GARMENT_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleGarmentChange(g.id)}
                  className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                    garmentId === g.id
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                      : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  {locale === 'te' ? g.te : g.en}
                </button>
              ))}
            </div>
          </div>

          {/* Silhouette & Bottom */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="outfit-silhouette" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'కట్ & శైలి' : 'Cut / Silhouette Preference'}
              </label>
              <select
                id="outfit-silhouette"
                value={silhouette}
                onChange={(e) => setSilhouette(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {selectedGarment.silhouettes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="outfit-bottom" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'బాటమ్ / దుపట్టా ఫినిషింగ్' : 'Bottom / Finish Style'}
              </label>
              <select
                id="outfit-bottom"
                value={bottomFinish}
                onChange={(e) => setBottomFinish(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {selectedGarment.bottoms.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Neckline & Sleeves */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="outfit-neck" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'నెక్‌లైన్' : 'Neckline Style'}
              </label>
              <select
                id="outfit-neck"
                value={neckPref}
                onChange={(e) => setNeckPref(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {NECK_PREFS.map((n) => (
                  <option key={n.id} value={n.id}>
                    {locale === 'te' ? n.te : n.en}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="outfit-sleeve" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'స్లీవ్స్' : 'Sleeve Preference'}
              </label>
              <select
                id="outfit-sleeve"
                value={sleevePref}
                onChange={(e) => setSleevePref(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {SLEEVE_PREFS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {locale === 'te' ? s.te : s.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fabric & Color Swatches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="outfit-fabric" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'ఫ్యాబ్రిక్ & నేత' : 'Preferred Fabric / Weave'}
              </label>
              <select
                id="outfit-fabric"
                value={fabricId}
                onChange={(e) => setFabricId(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {preselectedFabric && !INDIAN_FABRIC_TYPES.some((f) => f.id === preselectedFabric) && (
                  <option value={preselectedFabric}>{preselectedFabric}</option>
                )}
                {INDIAN_FABRIC_TYPES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {locale === 'te' ? f.te : f.en}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'రంగు ఎంపిక' : 'Colour Tone'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {INDIAN_COLOUR_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setSwatchId(sw.id)}
                    aria-label={locale === 'te' ? sw.nameTe : sw.nameEn}
                    title={locale === 'te' ? sw.nameTe : sw.nameEn}
                    className={`h-9 w-9 rounded-full border-2 transition-transform ${
                      swatchId === sw.id ? 'border-tejstitch-wine scale-110 ring-2 ring-tejstitch-gold' : 'border-white shadow'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <StudioFulfillmentPanel
            studioType="outfit"
            garmentLabel={selectedGarment.en}
            specSummaryText={summaryText}
            customizationSpec={customizationSpec}
            tailors={tailors}
            preselectedTailorId={preselectedTailorId}
            measurements={measurements}
            addresses={addresses}
            onReloadUserContext={onReloadUserContext}
            onSuccessOrder={setSubmittedOrder}
            quickMeasurementFields={OUTFIT_MEASUREMENT_FIELDS}
          />
        </Card>
      </div>
    </div>
  );
}
