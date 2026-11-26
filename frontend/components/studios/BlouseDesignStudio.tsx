'use client';

import React, { useMemo, useState } from 'react';
import { Info, Sparkles } from 'lucide-react';
import { TailorItem } from '@/lib/api/catalog';
import {
  AddressItem,
  MeasurementProfileItem,
  OrderRecord,
} from '@/lib/api/dashboards';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  formatStudioOrderConfirmation,
  INDIAN_COLOUR_SWATCHES,
  INDIAN_FABRIC_TYPES,
  StudioFulfillmentPanel,
  StudioMeasurementField,
} from './StudioShared';

type StudioStep = 1 | 2 | 3 | 4;

type NeckId = 'round' | 'boat' | 'vNeck' | 'square' | 'sweetheart' | 'highNeck' | 'keyhole';
type SleeveId = 'sleeveless' | 'short' | 'elbow' | 'threeQuarter' | 'puff' | 'designer';
type BackId = 'simpleBack' | 'deepBack' | 'dori' | 'keyholeBack' | 'embroideredBack';
type BlouseTypeId = 'traditional' | 'designer' | 'bridal' | 'pattu' | 'dailyWear' | 'contemporary';
type DecorationId = 'zari' | 'threadEmbroidery' | 'mirrorWork' | 'beads' | 'lace' | 'simpleFinish';

const BLOUSE_TYPE_IDS: BlouseTypeId[] = [
  'traditional',
  'designer',
  'bridal',
  'pattu',
  'dailyWear',
  'contemporary',
];

const NECK_IDS: NeckId[] = [
  'round',
  'boat',
  'vNeck',
  'square',
  'sweetheart',
  'highNeck',
  'keyhole',
];

const SLEEVE_IDS: SleeveId[] = [
  'sleeveless',
  'short',
  'elbow',
  'threeQuarter',
  'puff',
  'designer',
];

const BACK_IDS: BackId[] = [
  'simpleBack',
  'deepBack',
  'dori',
  'keyholeBack',
  'embroideredBack',
];

const DECORATION_IDS: DecorationId[] = [
  'zari',
  'threadEmbroidery',
  'mirrorWork',
  'beads',
  'lace',
  'simpleFinish',
];

function BlouseSvgBlueprint({
  blouseType,
  neck,
  sleeve,
  back,
  decoration,
  fabricId,
  colorHex,
  viewSide,
  ariaLabel,
}: {
  blouseType: BlouseTypeId;
  neck: NeckId;
  sleeve: SleeveId;
  back: BackId;
  decoration: DecorationId;
  fabricId: string;
  colorHex: string;
  viewSide: 'front' | 'back';
  ariaLabel: string;
}) {
  const strokeMain = '#4A1727';
  const hasBorderDecoration = decoration !== 'simpleFinish';
  const isRichBridal = blouseType === 'bridal' || decoration === 'zari' || decoration === 'mirrorWork';

  const neckStroke =
    decoration === 'zari'
      ? '#D4AF37'
      : decoration === 'lace'
      ? '#FAF5EC'
      : decoration === 'mirrorWork'
      ? '#E5D3B3'
      : decoration === 'threadEmbroidery'
      ? '#E2BD6B'
      : strokeMain;

  const frontNeckPath = useMemo(() => {
    switch (neck) {
      case 'boat':
        return 'M 86 55 Q 140 72 194 55 Z';
      case 'vNeck':
        return 'M 98 54 L 140 116 L 182 54 Z';
      case 'square':
        return 'M 100 54 L 100 100 L 180 100 L 180 54 Z';
      case 'sweetheart':
        return 'M 98 54 L 106 88 Q 124 108 140 93 Q 156 108 174 88 L 182 54 Z';
      case 'highNeck':
        return 'M 112 45 Q 140 53 168 45 L 172 60 Q 140 67 108 60 Z';
      case 'keyhole':
        return 'M 102 54 Q 140 72 178 54 M 140 72 C 125 84 125 108 140 116 C 155 108 155 84 140 72 Z';
      default: // round
        return 'M 100 54 Q 140 112 180 54 Z';
    }
  }, [neck]);

  const backNeckPath = useMemo(() => {
    switch (back) {
      case 'simpleBack':
        return 'M 104 54 Q 140 102 176 54 Z';
      case 'deepBack':
        return 'M 96 54 Q 140 152 184 54 Z';
      case 'dori':
        return 'M 98 54 Q 140 144 182 54 Z';
      case 'keyholeBack':
        return 'M 100 54 Q 140 72 180 54 M 140 72 C 120 88 120 124 140 136 C 160 124 160 88 140 72 Z';
      case 'embroideredBack':
        return 'M 98 54 L 108 112 L 140 134 L 172 112 L 182 54 Z';
      default:
        return 'M 100 54 Q 140 112 180 54 Z';
    }
  }, [back]);

  const sleeveShapes = useMemo(() => {
    switch (sleeve) {
      case 'sleeveless':
        return {
          left: 'M 72 60 L 67 110 L 74 106',
          right: 'M 208 60 L 213 110 L 206 106',
          hemLeft: null,
          hemRight: null,
        };
      case 'elbow':
        return {
          left: 'M 72 60 L 34 140 L 60 151 L 74 106 Z',
          right: 'M 208 60 L 246 140 L 220 151 L 206 106 Z',
          hemLeft: { x1: 37, y1: 135, x2: 59, y2: 145 },
          hemRight: { x1: 243, y1: 135, x2: 221, y2: 145 },
        };
      case 'threeQuarter':
        return {
          left: 'M 72 60 L 22 162 L 46 172 L 74 106 Z',
          right: 'M 208 60 L 258 162 L 234 172 L 206 106 Z',
          hemLeft: { x1: 25, y1: 157, x2: 46, y2: 166 },
          hemRight: { x1: 255, y1: 157, x2: 234, y2: 166 },
        };
      case 'puff':
        return {
          left: 'M 72 60 Q 32 72 44 106 L 68 112 L 74 102 Z',
          right: 'M 208 60 Q 248 72 236 106 L 212 112 L 206 102 Z',
          hemLeft: { x1: 46, y1: 103, x2: 67, y2: 109 },
          hemRight: { x1: 234, y1: 103, x2: 213, y2: 109 },
        };
      case 'designer':
        return {
          left: 'M 72 60 L 38 124 Q 24 136 58 136 L 74 102 Z',
          right: 'M 208 60 L 242 124 Q 256 136 222 136 L 206 102 Z',
          hemLeft: { x1: 35, y1: 130, x2: 57, y2: 132 },
          hemRight: { x1: 245, y1: 130, x2: 223, y2: 132 },
        };
      default: // short
        return {
          left: 'M 72 60 L 45 104 L 66 113 L 74 100 Z',
          right: 'M 208 60 L 235 104 L 214 113 L 206 100 Z',
          hemLeft: { x1: 47, y1: 100, x2: 65, y2: 108 },
          hemRight: { x1: 233, y1: 100, x2: 215, y2: 108 },
        };
    }
  }, [sleeve]);

  const fabricLower = fabricId.toLowerCase();
  const isSilkSheen = fabricLower.includes('silk') || fabricLower.includes('pattu');
  const isBrocade = fabricLower.includes('brocade');

  return (
    <svg
      viewBox="0 0 280 212"
      className="w-full max-w-[285px] mx-auto drop-shadow-sm"
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <pattern id="brocadeDots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="1.4" fill="rgba(226, 189, 107, 0.45)" />
        </pattern>
        <linearGradient id="silkHighlight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.12)" />
        </linearGradient>
      </defs>

      {/* Main Bodice */}
      <path
        d="M 72 60 L 100 52 L 180 52 L 208 60 L 206 106 L 198 164 L 82 164 L 74 106 Z"
        fill={colorHex}
        stroke={strokeMain}
        strokeWidth="2"
      />
      {isBrocade && (
        <path
          d="M 72 60 L 100 52 L 180 52 L 208 60 L 206 106 L 198 164 L 82 164 L 74 106 Z"
          fill="url(#brocadeDots)"
        />
      )}
      {isSilkSheen && (
        <path
          d="M 72 60 L 100 52 L 180 52 L 208 60 L 206 106 L 198 164 L 82 164 L 74 106 Z"
          fill="url(#silkHighlight)"
          pointerEvents="none"
        />
      )}

      {/* Sleeves */}
      <path d={sleeveShapes.left} fill={colorHex} stroke={strokeMain} strokeWidth="2" strokeLinejoin="round" />
      <path d={sleeveShapes.right} fill={colorHex} stroke={strokeMain} strokeWidth="2" strokeLinejoin="round" />

      {/* Neckline Cutout */}
      <path
        d={viewSide === 'front' ? frontNeckPath : backNeckPath}
        fill="#FAF5EC"
        stroke={neckStroke}
        strokeWidth={isRichBridal ? '3.5' : '2.4'}
        strokeDasharray={decoration === 'threadEmbroidery' ? '4 2.5' : undefined}
      />

      {/* Front Princess & Dart Seams + Hook Placket Cue */}
      {viewSide === 'front' && (
        <g stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" fill="none">
          <path d="M 102 60 Q 112 115 104 162" />
          <path d="M 178 60 Q 168 115 176 162" />
        </g>
      )}

      {/* Back Details: Simple Hook Placket, Dori Tassels, Embroidered Arch Filigree */}
      {viewSide === 'back' && back === 'simpleBack' && (
        <line x1="140" y1="86" x2="140" y2="162" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" strokeDasharray="3 3" />
      )}
      {viewSide === 'back' && back === 'dori' && (
        <g stroke="#E2BD6B" strokeWidth="1.8" fill="#E2BD6B">
          <line x1="106" y1="84" x2="174" y2="84" />
          <line x1="140" y1="84" x2="131" y2="110" />
          <line x1="140" y1="84" x2="149" y2="110" />
          <circle cx="131" cy="112" r="3" />
          <circle cx="149" cy="112" r="3" />
        </g>
      )}
      {viewSide === 'back' && back === 'embroideredBack' && (
        <g stroke="#E2BD6B" strokeWidth="1.6" fill="none">
          <path d="M 92 56 L 103 116 L 140 142 L 177 116 L 188 56" strokeDasharray="3 2" />
          <circle cx="140" cy="148" r="3" fill="#E2BD6B" />
          <circle cx="116" cy="134" r="2" fill="#E2BD6B" />
          <circle cx="164" cy="134" r="2" fill="#E2BD6B" />
        </g>
      )}

      {/* Decoration Motifs on Hem & Sleeves */}
      {hasBorderDecoration && (
        <g
          stroke={decoration === 'lace' ? '#FAF5EC' : '#E2BD6B'}
          strokeWidth={decoration === 'zari' ? '3.5' : '2'}
          strokeDasharray={
            decoration === 'threadEmbroidery'
              ? '3 2.5'
              : decoration === 'beads'
              ? '1 5'
              : undefined
          }
          strokeLinecap={decoration === 'beads' ? 'round' : 'butt'}
        >
          <line x1="84" y1="158" x2="196" y2="158" />
          {sleeveShapes.hemLeft && (
            <line
              x1={sleeveShapes.hemLeft.x1}
              y1={sleeveShapes.hemLeft.y1}
              x2={sleeveShapes.hemLeft.x2}
              y2={sleeveShapes.hemLeft.y2}
            />
          )}
          {sleeveShapes.hemRight && (
            <line
              x1={sleeveShapes.hemRight.x1}
              y1={sleeveShapes.hemRight.y1}
              x2={sleeveShapes.hemRight.x2}
              y2={sleeveShapes.hemRight.y2}
            />
          )}
        </g>
      )}

      {/* Mirror Work Diamond Accents */}
      {decoration === 'mirrorWork' && (
        <g fill="#FAF5EC" stroke="#E2BD6B" strokeWidth="1">
          {[96, 118, 140, 162, 184].map((x) => (
            <polygon key={x} points={`${x},150 ${x + 3},154 ${x},158 ${x - 3},154`} />
          ))}
        </g>
      )}

      {/* Bridal Shoulder Filigree */}
      {(blouseType === 'bridal' || blouseType === 'pattu') && (
        <g fill="#E2BD6B" opacity="0.85">
          <circle cx="88" cy="64" r="2" />
          <circle cx="94" cy="70" r="1.5" />
          <circle cx="192" cy="64" r="2" />
          <circle cx="186" cy="70" r="1.5" />
        </g>
      )}
    </svg>
  );
}

interface BlouseDesignStudioProps {
  tailors: TailorItem[];
  preselectedTailorId?: string;
  preselectedFabric?: string;
  sellerFabrics?: string[];
  sellerColors?: Array<{ name: string; hex: string }>;
  measurements: MeasurementProfileItem[];
  addresses: AddressItem[];
  onReloadUserContext: () => Promise<void>;
}

export function BlouseDesignStudio({
  tailors,
  preselectedTailorId,
  preselectedFabric,
  sellerFabrics = [],
  sellerColors = [],
  measurements,
  addresses,
  onReloadUserContext,
}: BlouseDesignStudioProps) {
  const { t, locale } = useI18n();
  const bs = t.blouseStudio;

  const [step, setStep] = useState<StudioStep>(1);
  const [blouseTypeId, setBlouseTypeId] = useState<BlouseTypeId>('pattu');
  const [neckId, setNeckId] = useState<NeckId>('boat');
  const [sleeveId, setSleeveId] = useState<SleeveId>('elbow');
  const [backId, setBackId] = useState<BackId>('dori');
  const [decorationId, setDecorationId] = useState<DecorationId>('zari');
  const [fabricId, setFabricId] = useState(preselectedFabric || INDIAN_FABRIC_TYPES[0].id);
  const [swatchHex, setSwatchHex] = useState(INDIAN_COLOUR_SWATCHES[0].hex);
  const [swatchNameEn, setSwatchNameEn] = useState(INDIAN_COLOUR_SWATCHES[0].nameEn);
  const [swatchNameTe, setSwatchNameTe] = useState(INDIAN_COLOUR_SWATCHES[0].nameTe);
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('back');
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  // Merge core + seller fabrics avoiding case-insensitive duplicates
  const sellerOnlyFabrics = useMemo(() => {
    const baseLower = new Set(INDIAN_FABRIC_TYPES.map((f) => f.en.toLowerCase()));
    return sellerFabrics.filter((sf) => sf && !baseLower.has(sf.toLowerCase()));
  }, [sellerFabrics]);

  // Merge core swatches + dynamic seller palette swatches
  const allSwatches = useMemo(() => {
    const seenHex = new Set(INDIAN_COLOUR_SWATCHES.map((s) => s.hex.toLowerCase()));
    const extra = sellerColors
      .filter((sc) => sc.hex && !seenHex.has(sc.hex.toLowerCase()))
      .slice(0, 6)
      .map((sc) => ({
        id: `seller-${sc.name}`,
        nameEn: sc.name,
        nameTe: sc.name,
        hex: sc.hex,
      }));
    return [...INDIAN_COLOUR_SWATCHES, ...extra];
  }, [sellerColors]);

  // Build localized 7 blouse measurement fields
  const measurementFields: StudioMeasurementField[] = useMemo(
    () => [
      {
        key: 'bust',
        labelEn: 'Bust',
        labelTe: 'ఛాతీ (బస్ట్)',
        placeholder: '36',
        guideEn: bs.measurements.guideTips.bust,
        guideTe: bs.measurements.guideTips.bust,
      },
      {
        key: 'waist',
        labelEn: 'Waist',
        labelTe: 'నడుము',
        placeholder: '30',
        guideEn: bs.measurements.guideTips.waist,
        guideTe: bs.measurements.guideTips.waist,
      },
      {
        key: 'shoulder',
        labelEn: 'Shoulder',
        labelTe: 'భుజం',
        placeholder: '14',
        guideEn: bs.measurements.guideTips.shoulder,
        guideTe: bs.measurements.guideTips.shoulder,
      },
      {
        key: 'blouse_length',
        labelEn: 'Blouse length',
        labelTe: 'బ్లౌజ్ పొడవు',
        placeholder: '14.5',
        guideEn: bs.measurements.guideTips.blouseLength,
        guideTe: bs.measurements.guideTips.blouseLength,
      },
      {
        key: 'sleeve_length',
        labelEn: 'Sleeve length',
        labelTe: 'చేతుల పొడవు',
        placeholder: '10',
        guideEn: bs.measurements.guideTips.sleeveLength,
        guideTe: bs.measurements.guideTips.sleeveLength,
      },
      {
        key: 'armhole',
        labelEn: 'Armhole',
        labelTe: 'ఆర్మ్‌హోల్ (చంక)',
        placeholder: '15.5',
        guideEn: bs.measurements.guideTips.armhole,
        guideTe: bs.measurements.guideTips.armhole,
      },
      {
        key: 'neck_depth',
        labelEn: 'Neck depth',
        labelTe: 'నెక్ లోతు',
        placeholder: '9.5',
        guideEn: bs.measurements.guideTips.neckDepth,
        guideTe: bs.measurements.guideTips.neckDepth,
      },
    ],
    [bs.measurements.guideTips]
  );

  if (submittedOrder) {
    return formatStudioOrderConfirmation(submittedOrder, locale, () => {
      setSubmittedOrder(null);
      setStep(1);
    });
  }

  const selectedFabricObj = INDIAN_FABRIC_TYPES.find((f) => f.id === fabricId);
  const fabricDisplay = selectedFabricObj
    ? locale === 'te'
      ? selectedFabricObj.te
      : selectedFabricObj.en
    : fabricId;
  const fabricEn = selectedFabricObj ? selectedFabricObj.en : fabricId;

  const summaryText = [
    `Blouse Design Studio Spec:`,
    `• Blouse Type: ${blouseTypeId}`,
    `• Neck Design: ${neckId}`,
    `• Sleeve Design: ${sleeveId}`,
    `• Back Design: ${backId}`,
    `• Decoration: ${decorationId}`,
    `• Fabric: ${fabricEn} (${swatchNameEn})`,
  ].join('\n');

  const customizationSpec = {
    studio: 'blouse_design_studio',
    blouse_type: bs.blouseTypes[blouseTypeId],
    neck_design: bs.necks[neckId],
    sleeve_design: bs.sleeves[sleeveId],
    back_design: bs.backs[backId],
    decoration: bs.decorations[decorationId],
    fabric: fabricEn,
    color_name: swatchNameEn,
    color_hex: swatchHex,
  };

  const stepItems: Array<{ id: StudioStep; label: string }> = [
    { id: 1, label: bs.steps.style },
    { id: 2, label: bs.steps.fabric },
    { id: 3, label: bs.steps.measurements },
    { id: 4, label: bs.steps.submit },
  ];

  return (
    <div className="space-y-5">
      {/* 4-Step Studio Progress Bar */}
      <div
        role="tablist"
        aria-label={bs.studioBadge}
        className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white p-2.5 rounded-2xl border border-tejstitch-beige shadow-sm"
      >
        {stepItems.map((st) => {
          const active = step === st.id;
          const completed = step > st.id;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStep(st.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-left transition-all border ${
                active
                  ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                  : completed
                  ? 'bg-[#E9F3EF] text-[#1B4D3E] border-[#BBD8CD]'
                  : 'bg-[#FAF5EC] text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STICKY VISUAL PREVIEW */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <Card className="p-5 sm:p-6 handloom-surface border-tejstitch-gold/40 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge variant="gold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {bs.studioBadge}
                </Badge>
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine mt-2">
                  {bs.previewTitle}
                </h2>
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
                    {side === 'front' ? bs.viewFront : bs.viewBack}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-tejstitch-beige py-5 px-4">
              <BlouseSvgBlueprint
                blouseType={blouseTypeId}
                neck={neckId}
                sleeve={sleeveId}
                back={backId}
                decoration={decorationId}
                fabricId={fabricId}
                colorHex={swatchHex}
                viewSide={previewSide}
                ariaLabel={`${bs.previewTitle} - ${previewSide === 'front' ? bs.viewFront : bs.viewBack}`}
              />
            </div>

            {/* Honest Blueprint Disclaimer (No False VTO Claims) */}
            <div className="rounded-xl bg-white/85 border border-tejstitch-beige p-3 flex items-start gap-2 text-[11px] text-stone-600">
              <Info className="w-4 h-4 text-tejstitch-gold shrink-0 mt-0.5" />
              <span>{bs.previewNote}</span>
            </div>

            {/* Live Spec Summary Grid */}
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
                <dt className="text-stone-500">{bs.sections.blouseType}</dt>
                <dd className="font-bold text-tejstitch-wine mt-0.5">{bs.blouseTypes[blouseTypeId]}</dd>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
                <dt className="text-stone-500">{bs.sections.neckDesign}</dt>
                <dd className="font-bold text-tejstitch-charcoal mt-0.5">{bs.necks[neckId]}</dd>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
                <dt className="text-stone-500">{bs.sections.sleeveDesign}</dt>
                <dd className="font-bold text-tejstitch-charcoal mt-0.5">{bs.sleeves[sleeveId]}</dd>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-tejstitch-beige">
                <dt className="text-stone-500">{bs.sections.backDesign}</dt>
                <dd className="font-bold text-tejstitch-charcoal mt-0.5">{bs.backs[backId]}</dd>
              </div>
            </dl>

            <div className="p-3 rounded-xl bg-white border border-tejstitch-beige flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-6 w-6 rounded-full border border-stone-300 shrink-0"
                  style={{ backgroundColor: swatchHex }}
                />
                <div className="min-w-0">
                  <p className="font-bold text-tejstitch-charcoal truncate">{fabricDisplay}</p>
                  <p className="text-stone-500 truncate">{locale === 'te' ? swatchNameTe : swatchNameEn}</p>
                </div>
              </div>
              <Badge variant="wine">{bs.decorations[decorationId]}</Badge>
            </div>

            {/* Real Blouse Photography Reference Strip */}
            <div className="pt-1 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-tejstitch-terracotta">
                {bs.inspirationStripLabel}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-24 rounded-xl overflow-hidden border border-tejstitch-beige bg-tejstitch-beige">
                  <SafeImage
                    src="/images/indian/cat-blouses.jpg"
                    alt="Indian hand-embroidered blouse back design"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="h-24 rounded-xl overflow-hidden border border-tejstitch-beige bg-tejstitch-beige">
                  <SafeImage
                    src="/images/indian/cat-tailoring-craft.jpg"
                    alt="Zari and silk blouse tailoring craft"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT STEP-BY-STEP CONFIGURATOR */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-5 sm:p-6 bg-white space-y-6">
            {step === 1 && (
              <div className="space-y-6">
                {/* 1. Blouse Type */}
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.blouseType}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BLOUSE_TYPE_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBlouseTypeId(id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                          blouseTypeId === id
                            ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                            : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                        }`}
                      >
                        {bs.blouseTypes[id]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Neck Designs (All 7) */}
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.neckDesign}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {NECK_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setNeckId(id);
                          setPreviewSide('front');
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                          neckId === id
                            ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                            : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                        }`}
                      >
                        {bs.necks[id]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Sleeve Designs (All 6) */}
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.sleeveDesign}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SLEEVE_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSleeveId(id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                          sleeveId === id
                            ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                            : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                        }`}
                      >
                        {bs.sleeves[id]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Back Designs (All 5) */}
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.backDesign}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BACK_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setBackId(id);
                          setPreviewSide('back');
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                          backId === id
                            ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-sm'
                            : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                        }`}
                      >
                        {bs.backs[id]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="button" variant="primary" onClick={() => setStep(2)}>
                    {bs.nextStep}
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                {/* 5. Fabric & Seller Fabrics + Colour Swatches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="blouse-fabric" className="block text-sm font-bold text-tejstitch-wine">
                      {bs.sections.fabric}
                    </label>
                    <select
                      id="blouse-fabric"
                      value={fabricId}
                      onChange={(e) => setFabricId(e.target.value)}
                      className="w-full min-h-[46px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
                    >
                      <optgroup label={bs.sections.standardFabricsGroup}>
                        {preselectedFabric &&
                          !INDIAN_FABRIC_TYPES.some((f) => f.id === preselectedFabric) &&
                          !sellerOnlyFabrics.includes(preselectedFabric) && (
                            <option value={preselectedFabric}>{preselectedFabric}</option>
                          )}
                        {INDIAN_FABRIC_TYPES.map((fab) => (
                          <option key={fab.id} value={fab.id}>
                            {locale === 'te' ? fab.te : fab.en}
                          </option>
                        ))}
                      </optgroup>
                      {sellerOnlyFabrics.length > 0 && (
                        <optgroup label={bs.sections.sellerFabricsGroup}>
                          {sellerOnlyFabrics.map((sf) => (
                            <option key={sf} value={sf}>
                              {sf}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                    <p className="text-[11px] text-stone-500">{bs.sections.otherFabricHint}</p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.colour}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {allSwatches.map((sw) => {
                        const selected = swatchHex.toLowerCase() === sw.hex.toLowerCase();
                        const label = locale === 'te' ? sw.nameTe : sw.nameEn;
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() => {
                              setSwatchHex(sw.hex);
                              setSwatchNameEn(sw.nameEn);
                              setSwatchNameTe(sw.nameTe);
                            }}
                            aria-label={label}
                            title={label}
                            className={`h-9 w-9 rounded-full border-2 transition-transform ${
                              selected
                                ? 'border-tejstitch-wine scale-110 ring-2 ring-tejstitch-gold'
                                : 'border-white shadow'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 6. Decoration (All 6) */}
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-wine">{bs.sections.decoration}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DECORATION_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDecorationId(id)}
                        className={`min-h-[46px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all ${
                          decorationId === id
                            ? 'bg-[#E9F3EF] text-[#1B4D3E] border-[#1B4D3E] shadow-sm'
                            : 'bg-tejstitch-cream/60 text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                        }`}
                      >
                        {bs.decorations[id]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    {bs.prevStep}
                  </Button>
                  <Button type="button" variant="primary" onClick={() => setStep(3)}>
                    {bs.nextStep}
                  </Button>
                </div>
              </div>
            )}

            {/* Persistent StudioFulfillmentPanel stays mounted across Steps 3 & 4 */}
            <div className={step === 3 || step === 4 ? 'block' : 'hidden'}>
              <StudioFulfillmentPanel
                studioType="blouse"
                garmentLabel={`Saree Blouse (${bs.blouseTypes[blouseTypeId]})`}
                specSummaryText={summaryText}
                customizationSpec={customizationSpec}
                tailors={tailors}
                preselectedTailorId={preselectedTailorId}
                measurements={measurements}
                addresses={addresses}
                onReloadUserContext={onReloadUserContext}
                onSuccessOrder={setSubmittedOrder}
                quickMeasurementFields={measurementFields}
                activeSection={step === 3 ? 'measurements' : 'submit'}
                onRequestPrevStep={() => setStep(step === 3 ? 2 : 3)}
                onRequestNextStep={() => setStep(4)}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
