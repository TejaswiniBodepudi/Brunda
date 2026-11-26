'use client';

import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { TailorItem } from '@/lib/api/catalog';
import {
  AddressItem,
  MeasurementProfileItem,
  OrderRecord,
} from '@/lib/api/dashboards';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  formatStudioOrderConfirmation,
  INDIAN_COLOUR_SWATCHES,
  INDIAN_FABRIC_TYPES,
  StudioFulfillmentPanel,
} from './StudioShared';

const NECK_OPTIONS = [
  { id: 'boat', en: 'Boat Neck', te: 'బోట్ నెక్' },
  { id: 'sweetheart', en: 'Sweetheart Cut', te: 'స్వీట్‌హార్ట్ నెక్' },
  { id: 'princess-square', en: 'Princess Square', te: 'ప్రిన్సెస్ స్క్వేర్' },
  { id: 'classic-round', en: 'Classic Round', te: 'సంప్రదాయ రౌండ్' },
  { id: 'high-collar', en: 'High Collar Zari', te: 'హై కాలర్ నెక్' },
];

const SLEEVE_OPTIONS = [
  { id: 'elbow-10', en: '10" Elbow Length', te: '10" మోచేయి స్లీవ్స్' },
  { id: 'classic-5', en: '5" Classic Short', te: '5" సాధారణ స్లీవ్స్' },
  { id: 'pattu-puff', en: 'Pattu Puff Sleeve', te: 'పట్టు పఫ్ స్లీవ్స్' },
  { id: 'sleeveless', en: 'Sleeveless', te: 'స్లీవ్‌లెస్' },
  { id: 'bell-frill', en: 'Bell / Frill Border', te: 'బెల్ / ఫ్రిల్ స్లీవ్స్' },
];

const BACK_OPTIONS = [
  { id: 'deep-u-dori', en: 'Deep U + Tassel Dori', te: 'డీప్ U + డోరీ & లట్కన్' },
  { id: 'potli-keyhole', en: 'Keyhole + Potli Buttons', te: 'కీహోల్ + పోట్లీ బటన్లు' },
  { id: 'temple-arch', en: 'Temple Arch Back', te: 'టెంపుల్ ఆర్చ్ బ్యాక్' },
  { id: 'sheer-brocade', en: 'Framed Brocade Back', te: 'ఫ్రేమ్డ్ బ్రొకేడ్ బ్యాక్' },
  { id: 'hook-simple', en: 'Clean Classic Hook', te: 'సాధారణ బ్యాక్ హుక్' },
];

const EMBROIDERY_OPTIONS = [
  { id: 'plain-lining', en: 'Pure Cotton Lining Only', te: 'స్వచ్ఛమైన లైనింగ్ మాత్రమే', tierTe: 'సాధారణ కుట్టు' },
  { id: 'piping-tassels', en: 'Gold Piping + Handmade Latkans', te: 'గోల్డ్ పైపింగ్ + లట్కన్లు', tierTe: 'పైపింగ్ వర్క్' },
  { id: 'mirror-resham', en: 'Mirror & Resham Thread', te: 'మిర్రర్ & రేషమ్ వర్క్', tierTe: 'మీడియం వర్క్' },
  { id: 'kundan-cutwork', en: 'Zari Cutwork & Kundan', te: 'జరీ కట్‌వర్క్ & కుందన్', tierTe: 'డిజైనర్ వర్క్' },
  { id: 'bridal-maggam', en: 'Bridal Maggam & Zardosi', te: 'బ్రైడల్ మగ్గం & జర్దోసీ', tierTe: 'పెళ్లి మగ్గం' },
];

const BLOUSE_MEASUREMENT_FIELDS = [
  { key: 'bust', labelEn: 'Upper Chest / Bust', labelTe: 'చెస్ట్ కొలత', placeholder: '36' },
  { key: 'waist', labelEn: 'Blouse Waist', labelTe: 'నడుము', placeholder: '30' },
  { key: 'blouse_length', labelEn: 'Blouse Length', labelTe: 'బ్లౌజ్ పొడవు', placeholder: '14.5' },
  { key: 'shoulder', labelEn: 'Shoulder Width', labelTe: 'భుజం', placeholder: '14' },
  { key: 'sleeve_length', labelEn: 'Sleeve Length', labelTe: 'చేతుల పొడవు', placeholder: '10' },
  { key: 'back_depth', labelEn: 'Back Neck Depth', labelTe: 'వెనుక నెక్ లోతు', placeholder: '9.5' },
];

function BlouseSvgBlueprint({
  neck,
  sleeve,
  back,
  embroidery,
  colorHex,
  viewSide,
}: {
  neck: string;
  sleeve: string;
  back: string;
  embroidery: string;
  colorHex: string;
  viewSide: 'front' | 'back';
}) {
  const zariAccent = embroidery !== 'plain-lining';
  const richMaggam = embroidery === 'kundan-cutwork' || embroidery === 'bridal-maggam';

  const frontNeckPath = useMemo(() => {
    switch (neck) {
      case 'boat':
        return 'M 88 55 Q 140 72 192 55';
      case 'sweetheart':
        return 'M 98 55 L 106 88 Q 124 106 140 94 Q 156 106 174 88 L 182 55';
      case 'princess-square':
        return 'M 100 55 L 100 98 L 180 98 L 180 55';
      case 'high-collar':
        return 'M 110 48 Q 140 58 170 48 L 170 60 Q 140 68 110 60 Z';
      default:
        return 'M 102 55 Q 140 112 178 55';
    }
  }, [neck]);

  const backNeckPath = useMemo(() => {
    switch (back) {
      case 'potli-keyhole':
        return 'M 98 55 Q 140 76 182 55 M 140 72 C 122 85 122 118 140 128 C 158 118 158 85 140 72';
      case 'temple-arch':
        return 'M 98 55 L 108 112 L 140 132 L 172 112 L 182 55';
      case 'sheer-brocade':
        return 'M 95 55 Q 140 68 185 55 M 106 72 L 106 122 Q 140 136 174 122 L 174 72 Z';
      case 'hook-simple':
        return 'M 104 55 Q 140 100 176 55 M 140 84 L 140 158';
      default:
        return 'M 98 55 Q 140 144 182 55';
    }
  }, [back]);

  const sleeveShapes = useMemo(() => {
    if (sleeve === 'sleeveless') {
      return { left: 'M 72 60 L 66 112', right: 'M 208 60 L 214 112' };
    }
    if (sleeve === 'elbow-10') {
      return {
        left: 'M 72 60 L 32 142 L 60 154 L 74 106',
        right: 'M 208 60 L 248 142 L 220 154 L 206 106',
      };
    }
    if (sleeve === 'pattu-puff') {
      return {
        left: 'M 72 60 Q 34 74 44 104 L 68 110 L 74 102',
        right: 'M 208 60 Q 246 74 236 104 L 212 110 L 206 102',
      };
    }
    if (sleeve === 'bell-frill') {
      return {
        left: 'M 72 60 L 42 126 Q 30 136 58 136 L 74 102',
        right: 'M 208 60 L 238 126 Q 250 136 222 136 L 206 102',
      };
    }
    return {
      left: 'M 72 60 L 44 104 L 66 114 L 74 100',
      right: 'M 208 60 L 236 104 L 214 114 L 206 100',
    };
  }, [sleeve]);

  return (
    <svg viewBox="0 0 280 210" className="w-full max-w-[270px] mx-auto drop-shadow-sm" role="img" aria-label="Blouse silhouette blueprint">
      {/* Torso Fill */}
      <path
        d="M 72 60 L 100 52 L 180 52 L 208 60 L 206 106 L 198 164 L 82 164 L 74 106 Z"
        fill={colorHex}
        stroke="#4A1727"
        strokeWidth="2"
      />
      {/* Left & Right Sleeves */}
      <path d={sleeveShapes.left} fill={colorHex} stroke="#4A1727" strokeWidth="2" strokeLinejoin="round" />
      <path d={sleeveShapes.right} fill={colorHex} stroke="#4A1727" strokeWidth="2" strokeLinejoin="round" />

      {/* Neck Cutout Fill */}
      <path
        d={viewSide === 'front' ? frontNeckPath : backNeckPath}
        fill="#FAF5EC"
        stroke={zariAccent ? '#D4AF37' : '#4A1727'}
        strokeWidth={richMaggam ? '4' : '2.5'}
        strokeDasharray={embroidery === 'mirror-resham' ? '4 3' : undefined}
      />

      {/* Tassel Dori */}
      {viewSide === 'back' && back === 'deep-u-dori' && (
        <g stroke="#D4AF37" strokeWidth="1.8" fill="#D4AF37">
          <line x1="108" y1="84" x2="172" y2="84" />
          <line x1="140" y1="84" x2="132" y2="108" />
          <line x1="140" y1="84" x2="148" y2="108" />
          <circle cx="132" cy="110" r="3" />
          <circle cx="148" cy="110" r="3" />
        </g>
      )}

      {/* Princess seams on front */}
      {viewSide === 'front' && (
        <g stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" fill="none">
          <path d="M 102 60 Q 112 115 104 162" />
          <path d="M 178 60 Q 168 115 176 162" />
        </g>
      )}

      {/* Gold Zari Sleeve & Hem Border Accent */}
      {zariAccent && sleeve !== 'sleeveless' && (
        <g stroke="#E2BD6B" strokeWidth={richMaggam ? '3.5' : '2'} strokeDasharray={richMaggam ? '2 2' : undefined}>
          <line x1="82" y1="158" x2="198" y2="158" />
          {sleeve === 'elbow-10' ? (
            <>
              <line x1="34" y1="138" x2="58" y2="149" />
              <line x1="246" y1="138" x2="222" y2="149" />
            </>
          ) : (
            <>
              <line x1="46" y1="102" x2="66" y2="110" />
              <line x1="234" y1="102" x2="214" y2="110" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

interface BlouseDesignStudioProps {
  tailors: TailorItem[];
  preselectedTailorId?: string;
  preselectedFabric?: string;
  measurements: MeasurementProfileItem[];
  addresses: AddressItem[];
  onReloadUserContext: () => Promise<void>;
}

export function BlouseDesignStudio({
  tailors,
  preselectedTailorId,
  preselectedFabric,
  measurements,
  addresses,
  onReloadUserContext,
}: BlouseDesignStudioProps) {
  const { locale } = useI18n();

  const [neckId, setNeckId] = useState(NECK_OPTIONS[0].id);
  const [sleeveId, setSleeveId] = useState(SLEEVE_OPTIONS[0].id);
  const [backId, setBackId] = useState(BACK_OPTIONS[0].id);
  const [embroideryId, setEmbroideryId] = useState(EMBROIDERY_OPTIONS[1].id);
  const [fabricId, setFabricId] = useState(preselectedFabric || INDIAN_FABRIC_TYPES[0].id);
  const [swatchId, setSwatchId] = useState(INDIAN_COLOUR_SWATCHES[0].id);
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('back');
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  const selectedNeck = NECK_OPTIONS.find((n) => n.id === neckId) || NECK_OPTIONS[0];
  const selectedSleeve = SLEEVE_OPTIONS.find((s) => s.id === sleeveId) || SLEEVE_OPTIONS[0];
  const selectedBack = BACK_OPTIONS.find((b) => b.id === backId) || BACK_OPTIONS[0];
  const selectedEmbroidery = EMBROIDERY_OPTIONS.find((e) => e.id === embroideryId) || EMBROIDERY_OPTIONS[0];
  const selectedFabric =
    INDIAN_FABRIC_TYPES.find((f) => f.id === fabricId) ||
    ({ id: fabricId, en: fabricId, te: fabricId });
  const selectedSwatch = INDIAN_COLOUR_SWATCHES.find((c) => c.id === swatchId) || INDIAN_COLOUR_SWATCHES[0];

  if (submittedOrder) {
    return formatStudioOrderConfirmation(submittedOrder, locale, () => setSubmittedOrder(null));
  }

  const summaryText = [
    `Blouse Design Studio Spec:`,
    `• Front Neck: ${selectedNeck.en}`,
    `• Sleeves: ${selectedSleeve.en}`,
    `• Back Design: ${selectedBack.en}`,
    `• Work / Embroidery: ${selectedEmbroidery.en}`,
    `• Fabric: ${selectedFabric.en} (${selectedSwatch.nameEn})`,
  ].join('\n');

  const customizationSpec = {
    studio: 'blouse_design_studio',
    neck_design: selectedNeck.en,
    sleeve_design: selectedSleeve.en,
    back_design: selectedBack.en,
    embroidery: selectedEmbroidery.en,
    fabric: selectedFabric.en,
    color_name: selectedSwatch.nameEn,
    color_hex: selectedSwatch.hex,
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Sticky Visual Blueprint Card */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <Card className="p-6 handloom-surface border-tejstitch-gold/40 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Badge variant="gold">
                <Sparkles className="w-3.5 h-3.5" />
                {locale === 'te' ? 'బ్లౌజ్ డిజైన్ ప్రివ్యూ' : 'Interactive Blueprint'}
              </Badge>
              <h3 className="font-editorial text-xl font-bold text-tejstitch-wine mt-2">
                {locale === 'te' ? 'మీ కస్టమ్ బ్లౌజ్ రూపురేఖ' : 'Your Custom Blouse Spec'}
              </h3>
            </div>
            <div className="inline-flex rounded-xl border border-tejstitch-beige bg-white p-1">
              {(['front', 'back'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setPreviewSide(side)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    previewSide === side ? 'bg-tejstitch-wine text-white' : 'text-stone-600'
                  }`}
                >
                  {side === 'front'
                    ? locale === 'te' ? 'ముందు' : 'Front'
                    : locale === 'te' ? 'వెనుక' : 'Back'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-tejstitch-beige py-5 px-4">
            <BlouseSvgBlueprint
              neck={neckId}
              sleeve={sleeveId}
              back={backId}
              embroidery={embroideryId}
              colorHex={selectedSwatch.hex}
              viewSide={previewSide}
            />
          </div>

          <dl className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
              <dt className="text-stone-500">{locale === 'te' ? 'నెక్' : 'Neck Cut'}</dt>
              <dd className="font-bold text-tejstitch-charcoal mt-0.5">
                {locale === 'te' ? selectedNeck.te : selectedNeck.en}
              </dd>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
              <dt className="text-stone-500">{locale === 'te' ? 'చేతులు' : 'Sleeves'}</dt>
              <dd className="font-bold text-tejstitch-charcoal mt-0.5">
                {locale === 'te' ? selectedSleeve.te : selectedSleeve.en}
              </dd>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
              <dt className="text-stone-500">{locale === 'te' ? 'వెనుక డిజైన్' : 'Back Style'}</dt>
              <dd className="font-bold text-tejstitch-charcoal mt-0.5">
                {locale === 'te' ? selectedBack.te : selectedBack.en}
              </dd>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
              <dt className="text-stone-500">{locale === 'te' ? 'వర్క్' : 'Embroidery'}</dt>
              <dd className="font-bold text-tejstitch-wine mt-0.5">
                {locale === 'te' ? selectedEmbroidery.te : selectedEmbroidery.en}
              </dd>
            </div>
          </dl>

          <div className="p-3 rounded-xl bg-white border border-tejstitch-beige flex items-center gap-3 text-xs">
            <span
              className="h-6 w-6 rounded-full border border-stone-300 shrink-0"
              style={{ backgroundColor: selectedSwatch.hex }}
            />
            <div>
              <p className="font-bold text-tejstitch-charcoal">
                {locale === 'te' ? selectedFabric.te : selectedFabric.en}
              </p>
              <p className="text-stone-500">
                {locale === 'te' ? selectedSwatch.nameTe : selectedSwatch.nameEn}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Configurator Controls + Real Tailor Submission */}
      <div className="lg:col-span-7 space-y-6">
        <Card className="p-6 bg-white space-y-6">
          {/* Neck Design */}
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-tejstitch-wine">
              {locale === 'te' ? 'ముందు నెక్ డిజైన్ ఎంచుకోండి' : 'Front Neck Design'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NECK_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setNeckId(opt.id);
                    setPreviewSide('front');
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                    neckId === opt.id
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                      : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  {locale === 'te' ? opt.te : opt.en}
                </button>
              ))}
            </div>
          </div>

          {/* Sleeve Design */}
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-tejstitch-wine">
              {locale === 'te' ? 'స్లీవ్ పొడవు & శైలి' : 'Sleeve Design'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SLEEVE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSleeveId(opt.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                    sleeveId === opt.id
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                      : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  {locale === 'te' ? opt.te : opt.en}
                </button>
              ))}
            </div>
          </div>

          {/* Back Design */}
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-tejstitch-wine">
              {locale === 'te' ? 'వెనుక నెక్ డిజైన్' : 'Back Design'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BACK_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setBackId(opt.id);
                    setPreviewSide('back');
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                    backId === opt.id
                      ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                      : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  {locale === 'te' ? opt.te : opt.en}
                </button>
              ))}
            </div>
          </div>

          {/* Embroidery */}
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-tejstitch-wine">
              {locale === 'te' ? 'మగ్గం & ఎంబ్రాయిడరీ వర్క్' : 'Embroidery & Finishing Options'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {EMBROIDERY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEmbroideryId(opt.id)}
                  className={`min-h-[46px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-all ${
                    embroideryId === opt.id
                      ? 'bg-[#E9F3EF] text-[#1B4D3E] border-[#1B4D3E] shadow-sm'
                      : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                  }`}
                >
                  <span>{locale === 'te' ? opt.te : opt.en}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Fabric & Colour */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="blouse-fabric" className="block text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'ఫ్యాబ్రిక్ రకం' : 'Fabric Selection'}
              </label>
              <select
                id="blouse-fabric"
                value={fabricId}
                onChange={(e) => setFabricId(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                {preselectedFabric && !INDIAN_FABRIC_TYPES.some((f) => f.id === preselectedFabric) && (
                  <option value={preselectedFabric}>{preselectedFabric}</option>
                )}
                {INDIAN_FABRIC_TYPES.map((fab) => (
                  <option key={fab.id} value={fab.id}>
                    {locale === 'te' ? fab.te : fab.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-bold text-tejstitch-wine">
                {locale === 'te' ? 'రంగు షేడ్' : 'Colour Shade'}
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
            studioType="blouse"
            garmentLabel="Saree Blouse"
            specSummaryText={summaryText}
            customizationSpec={customizationSpec}
            tailors={tailors}
            preselectedTailorId={preselectedTailorId}
            measurements={measurements}
            addresses={addresses}
            onReloadUserContext={onReloadUserContext}
            onSuccessOrder={setSubmittedOrder}
            quickMeasurementFields={BLOUSE_MEASUREMENT_FIELDS}
          />
        </Card>
      </div>
    </div>
  );
}
