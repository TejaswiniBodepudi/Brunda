'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Lock,
  MapPin,
  Ruler,
  Scissors,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { TailorItem } from '@/lib/api/catalog';
import {
  AddressItem,
  createMeasurementProfile,
  createStitchingOrder,
  MeasurementProfileItem,
  OrderRecord,
  uploadImageFile,
} from '@/lib/api/dashboards';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { validateUploadImageFile } from '@/lib/studio/validation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PrivateMediaImage } from '@/components/ui/PrivateMediaImage';

export interface SwatchOption {
  id: string;
  nameEn: string;
  nameTe: string;
  hex: string;
}

export const INDIAN_COLOUR_SWATCHES: SwatchOption[] = [
  { id: 'maroon', nameEn: 'Guntur Maroon', nameTe: 'గుంటూరు మెరూన్', hex: '#641E36' },
  { id: 'gold', nameEn: 'Antique Zari Gold', nameTe: 'జరీ బంగారు', hex: '#B68D40' },
  { id: 'deepgreen', nameEn: 'Peacock Deep Green', nameTe: 'నెమలి ఆకుపచ్చ', hex: '#1B4D3E' },
  { id: 'terracotta', nameEn: 'Terracotta Rust', nameTe: 'టెర్రాకోటా', hex: '#B85A3A' },
  { id: 'ivory', nameEn: 'Warm Ivory', nameTe: 'దంతపు తెలుపు', hex: '#EFE4D2' },
  { id: 'rani', nameEn: 'Rani Magenta', nameTe: 'రాణి పింక్', hex: '#9E2A5B' },
  { id: 'mustard', nameEn: 'Haldi Mustard', nameTe: 'పసుపు', hex: '#C68B22' },
  { id: 'indigo', nameEn: 'Kalamkari Indigo', nameTe: 'నీలిమందు', hex: '#263C5A' },
];

export const INDIAN_FABRIC_TYPES = [
  { id: 'silk', en: 'Silk', te: 'సిల్క్ (పట్టు)' },
  { id: 'cotton', en: 'Cotton', te: 'కాటన్' },
  { id: 'velvet', en: 'Velvet', te: 'వెల్వెట్' },
  { id: 'brocade', en: 'Brocade', te: 'బ్రొకేడ్' },
  { id: 'saree-running', en: 'Own Saree Running Piece / Lining Silk', te: 'స్వంత చీర బ్లౌజ్ పీస్ / లైనింగ్ సిల్క్' },
  { id: 'mangalagiri-silk-cotton', en: 'Mangalagiri Silk Cotton', te: 'మంగళగిరి పట్టు కాటన్' },
  { id: 'uppada-pattu', en: 'Uppada Pattu & Tissue Silk', te: 'ఉప్పాడ పట్టు & టిష్యూ సిల్క్' },
  { id: 'kalamkari-cotton', en: 'Kalamkari Hand-Block Cotton', te: 'కలంకారీ కాటన్' },
];

export function formatStudioOrderConfirmation(
  order: OrderRecord,
  locale: 'en' | 'te',
  onReset: () => void
) {
  return <StudioOrderConfirmationCard order={order} locale={locale} onReset={onReset} />;
}

function StudioOrderConfirmationCard({
  order,
  onReset,
}: {
  order: OrderRecord;
  locale: 'en' | 'te';
  onReset: () => void;
}) {
  const { t, locale } = useI18n();
  const f = t.blouseStudio.fulfillment;
  const tailorDisplay = order.tailor_name || (locale === 'te' ? 'మీ టైలర్' : 'your selected tailor');

  return (
    <Card className="p-6 sm:p-8 bg-[#FAF5EC] border-2 border-tejstitch-gold/40 space-y-4">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-full bg-[#E9F3EF] text-[#1B4D3E] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-gold">
            {f.confirmKicker}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-tejstitch-wine mt-0.5">
            {order.order_number}
          </h3>
          <p className="text-sm text-stone-700 mt-1">
            {f.confirmBodyPrefix} <strong>{tailorDisplay}</strong>. {f.confirmBodySuffix}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/dashboard/customer">
          <Button variant="primary">
            <Scissors className="w-4 h-4" />
            {f.trackBtn}
          </Button>
        </Link>
        <Button variant="outline" onClick={onReset}>
          {f.createAnotherBtn}
        </Button>
      </div>
    </Card>
  );
}

export interface StudioMeasurementField {
  key: string;
  labelEn: string;
  labelTe: string;
  placeholder: string;
  guideEn?: string;
  guideTe?: string;
}

interface StudioFulfillmentPanelProps {
  studioType: 'blouse' | 'outfit';
  garmentLabel: string;
  specSummaryText: string;
  customizationSpec: Record<string, unknown>;
  tailors: TailorItem[];
  preselectedTailorId?: string;
  measurements: MeasurementProfileItem[];
  addresses: AddressItem[];
  onReloadUserContext: () => Promise<void>;
  onSuccessOrder: (order: OrderRecord) => void;
  quickMeasurementFields: StudioMeasurementField[];
  activeSection?: 'all' | 'measurements' | 'submit';
  onRequestPrevStep?: () => void;
  onRequestNextStep?: () => void;
}

export function StudioFulfillmentPanel({
  studioType,
  garmentLabel,
  specSummaryText,
  customizationSpec,
  tailors,
  preselectedTailorId,
  measurements,
  addresses,
  onReloadUserContext,
  onSuccessOrder,
  quickMeasurementFields,
  activeSection = 'all',
  onRequestPrevStep,
  onRequestNextStep,
}: StudioFulfillmentPanelProps) {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const ms = t.blouseStudio.measurements;
  const f = t.blouseStudio.fulfillment;

  const [tailorSelectMode, setTailorSelectMode] = useState<'preferred' | 'suggest'>('preferred');
  const [tailorId, setTailorId] = useState(preselectedTailorId || '');
  const [measurementId, setMeasurementId] = useState('');
  const [addressId, setAddressId] = useState('');
  const [pickupSlot, setPickupSlot] = useState('Morning (10 AM - 1 PM)');
  const [preferredDueDate, setPreferredDueDate] = useState('');
  const [budgetRange, setBudgetRange] = useState('₹600 – ₹1,200');
  const [extraNotes, setExtraNotes] = useState('');
  const [refUrls, setRefUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // Inline quick measurement option & expandable measurement guide
  const [useInlineMeasurements, setUseInlineMeasurements] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [quickMetrics, setQuickMetrics] = useState<Record<string, string>>({});
  const [saveProfileForLater, setSaveProfileForLater] = useState(true);
  const [profileTitle, setProfileTitle] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  useEffect(() => {
    if (preselectedTailorId && tailors.some((tlr) => tlr.id === preselectedTailorId)) {
      setTailorId(preselectedTailorId);
    } else if (!tailorId && tailors[0]) {
      setTailorId(tailors[0].id);
    }
  }, [preselectedTailorId, tailors, tailorId]);

  useEffect(() => {
    if (!addressId && addresses[0]) {
      setAddressId(addresses.find((a) => a.is_default)?.id || addresses[0].id);
    }
  }, [addresses, addressId]);

  useEffect(() => {
    if (!measurementId && measurements[0] && !useInlineMeasurements) {
      setMeasurementId(measurements.find((m) => m.is_default)?.id || measurements[0].id);
    }
  }, [measurements, measurementId, useInlineMeasurements]);

  const suggestedTailors = useMemo(() => {
    return [...tailors]
      .sort((a, b) => {
        const availA = a.availability === 'available' ? 1 : 0;
        const availB = b.availability === 'available' ? 1 : 0;
        if (availA !== availB) return availB - availA;
        const ratingDiff = Number(b.rating_avg || 0) - Number(a.rating_avg || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return a.average_turnaround_days - b.average_turnaround_days;
      })
      .slice(0, 4);
  }, [tailors]);

  const selectedTailor = tailors.find((tlr) => tlr.id === tailorId) || null;

  const handleUploadInspiration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateUploadImageFile(file);
    if (!validation.ok) {
      setErrorMsg(
        validation.reason === 'type' ? f.errors.invalidImageType : f.errors.invalidImageSize
      );
      return;
    }

    if (!user) {
      setErrorMsg(f.errors.signInUpload);
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    try {
      const url = await uploadImageFile(file, {
        visibility: 'private',
        category: studioType === 'blouse' ? 'blouse_design_ref' : 'outfit_design_ref',
      });
      setRefUrls((prev) => [...prev, url]);
    } catch {
      setErrorMsg(f.errors.uploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg(f.errors.signInSubmit);
      return;
    }
    if (user.role !== 'customer') {
      setErrorMsg(f.errors.customerOnly);
      return;
    }
    if (!tailorId || !selectedTailor) {
      setErrorMsg(f.errors.selectTailor);
      return;
    }
    if (preferredDueDate && preferredDueDate < todayIso) {
      setErrorMsg(f.errors.pastDueDate);
      return;
    }

    setSubmitting(true);
    try {
      let attachedMeasurementId = measurementId;
      const enteredMetrics = quickMeasurementFields
        .filter((fld) => Number(quickMetrics[fld.key]) > 0)
        .map((fld) => ({
          metric_key: fld.key,
          label_en: fld.labelEn,
          label_te: fld.labelTe,
          value: String(Number(quickMetrics[fld.key])),
        }));

      if (useInlineMeasurements && enteredMetrics.length > 0 && saveProfileForLater) {
        const defaultName =
          locale === 'te'
            ? studioType === 'blouse'
              ? 'నా బ్లౌజ్ కొలతలు'
              : 'నా దుస్తుల కొలతలు'
            : studioType === 'blouse'
            ? 'Studio Blouse Fit'
            : 'Custom Outfit Fit';

        const createdProfile = await createMeasurementProfile({
          profile_name: profileTitle.trim() || defaultName,
          garment_type: studioType === 'blouse' ? 'Blouse' : garmentLabel,
          unit: 'inches',
          capture_method: 'self',
          is_default: measurements.length === 0,
          notes: 'Created from Interactive Design Studio',
          values: enteredMetrics,
        });
        attachedMeasurementId = createdProfile.id;
        await onReloadUserContext();
      }

      const inlineMetricsText =
        useInlineMeasurements && enteredMetrics.length > 0
          ? `\nMeasurements (in): ${enteredMetrics.map((m) => `${m.label_en}=${m.value}"`).join(', ')}`
          : '';

      const dueBudgetText = [
        preferredDueDate ? `Target Date: ${preferredDueDate}` : '',
        budgetRange ? `Budget Range: ${budgetRange}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const combinedNotes = [
        specSummaryText,
        dueBudgetText,
        inlineMetricsText.trim(),
        extraNotes.trim() ? `Customer Notes: ${extraNotes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const order = await createStitchingOrder({
        order_type: 'custom_stitching',
        garment_type: garmentLabel,
        tailor: tailorId,
        measurement_profile:
          useInlineMeasurements && !saveProfileForLater
            ? undefined
            : attachedMeasurementId || undefined,
        pickup_address: addressId || undefined,
        delivery_address: addressId || undefined,
        city: selectedTailor.city || user.city || 'Guntur',
        scheduled_pickup_slot: pickupSlot,
        estimated_due_date: preferredDueDate || undefined,
        customer_instructions: combinedNotes,
        reference_image_urls: refUrls,
        items: [
          {
            item_title: garmentLabel,
            quantity: 1,
            unit_price_inr: selectedTailor.starting_price_inr || '450.00',
            customization_spec: {
              ...customizationSpec,
              budget_range: budgetRange,
              inline_measurements: enteredMetrics,
            },
          },
        ],
      });
      onSuccessOrder(order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : f.errors.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const showMeasurements = activeSection === 'all' || activeSection === 'measurements';
  const showSubmit = activeSection === 'all' || activeSection === 'submit';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {showMeasurements && (
        <div className="space-y-4">
          {/* Header + Privacy Badge + Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-sm font-bold text-tejstitch-wine flex items-center gap-1.5">
                <Ruler className="w-4 h-4" />
                {ms.title}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B4D3E]">
                <Lock className="w-3 h-3" />
                {ms.privacyBadge}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUseInlineMeasurements((prev) => !prev)}
              className="text-xs font-semibold text-tejstitch-burgundy underline"
            >
              {useInlineMeasurements ? ms.useSavedToggle : ms.enterInlineToggle}
            </button>
          </div>

          {!useInlineMeasurements ? (
            <select
              aria-label={ms.title}
              value={measurementId}
              onChange={(e) => setMeasurementId(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
            >
              <option value="">{ms.sampleGarmentOption}</option>
              {measurements.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.profile_name} ({m.garment_type} • {m.values.length})
                </option>
              ))}
            </select>
          ) : (
            <div className="p-4 rounded-2xl bg-tejstitch-ivory border border-tejstitch-beige space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {quickMeasurementFields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label
                      htmlFor={`${studioType}-metric-${field.key}`}
                      className="block text-xs font-semibold text-stone-700"
                    >
                      {locale === 'te' ? field.labelTe : field.labelEn} ({ms.unitLabel})
                    </label>
                    <input
                      id={`${studioType}-metric-${field.key}`}
                      type="number"
                      step="0.25"
                      min="0"
                      placeholder={field.placeholder}
                      value={quickMetrics[field.key] || ''}
                      onChange={(e) =>
                        setQuickMetrics((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full min-h-[42px] rounded-lg border border-tejstitch-beige bg-white px-2.5 text-sm"
                    />
                  </div>
                ))}
              </div>
              {user && (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 font-medium text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveProfileForLater}
                      onChange={(e) => setSaveProfileForLater(e.target.checked)}
                      className="rounded border-tejstitch-wine text-tejstitch-wine"
                    />
                    {ms.saveToProfileLabel}
                  </label>
                  {saveProfileForLater && (
                    <input
                      type="text"
                      value={profileTitle}
                      onChange={(e) => setProfileTitle(e.target.value)}
                      placeholder={ms.profileNamePlaceholder}
                      className="min-h-[36px] rounded-lg border border-tejstitch-beige bg-white px-2.5 text-xs flex-1 min-w-[200px]"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Expandable Measurement Guide */}
          {quickMeasurementFields.some((fld) => fld.guideEn) && (
            <div className="rounded-xl border border-tejstitch-gold/40 bg-[#FAF5EC] overflow-hidden">
              <button
                type="button"
                aria-expanded={showGuide}
                onClick={() => setShowGuide((prev) => !prev)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-tejstitch-wine hover:bg-tejstitch-cream/80"
              >
                <span className="flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5" />
                  {ms.guideToggle}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showGuide ? 'rotate-180' : ''}`}
                />
              </button>
              {showGuide && (
                <dl className="px-4 pb-3.5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs border-t border-tejstitch-beige">
                  {quickMeasurementFields.map((fld) => (
                    <div key={fld.key} className="rounded-lg bg-white p-2.5 border border-tejstitch-beige/80">
                      <dt className="font-bold text-tejstitch-wine">
                        {locale === 'te' ? fld.labelTe : fld.labelEn}
                      </dt>
                      <dd className="text-stone-600 mt-0.5 leading-relaxed">
                        {locale === 'te' ? fld.guideTe : fld.guideEn}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          {/* Address & Pickup Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor={`${studioType}-addr`} className="block text-xs font-semibold text-stone-700">
                {f.pickupAddress}
              </label>
              <select
                id={`${studioType}-addr`}
                value={addressId}
                onChange={(e) => setAddressId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                <option value="">{addresses.length === 0 ? f.noSavedAddress : f.chooseAddress}</option>
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}: {a.line1}, {a.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor={`${studioType}-slot`} className="block text-xs font-semibold text-stone-700">
                {f.pickupSlot}
              </label>
              <select
                id={`${studioType}-slot`}
                value={pickupSlot}
                onChange={(e) => setPickupSlot(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
              >
                <option value="Morning (10 AM - 1 PM)">{f.slotMorning}</option>
                <option value="Afternoon (2 PM - 5 PM)">{f.slotAfternoon}</option>
                <option value="Evening (5 PM - 8 PM)">{f.slotEvening}</option>
              </select>
            </div>
          </div>

          {activeSection === 'measurements' && (onRequestPrevStep || onRequestNextStep) && (
            <div className="flex justify-between pt-2">
              {onRequestPrevStep ? (
                <Button type="button" variant="outline" onClick={onRequestPrevStep}>
                  {t.blouseStudio.prevStep}
                </Button>
              ) : (
                <span />
              )}
              {onRequestNextStep && (
                <Button type="button" variant="primary" onClick={onRequestNextStep}>
                  {t.blouseStudio.nextStep}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {showSubmit && (
        <div className="space-y-5">
          {/* Tailor Selection Mode: Preferred vs Suggestions */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-tejstitch-wine">
                {f.tailorSectionTitle}
              </span>
              <div className="inline-flex rounded-xl border border-tejstitch-beige bg-tejstitch-cream p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTailorSelectMode('preferred')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    tailorSelectMode === 'preferred'
                      ? 'bg-tejstitch-wine text-white'
                      : 'text-tejstitch-charcoal'
                  }`}
                >
                  {f.modePreferred}
                </button>
                <button
                  type="button"
                  onClick={() => setTailorSelectMode('suggest')}
                  className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition-colors ${
                    tailorSelectMode === 'suggest'
                      ? 'bg-tejstitch-wine text-white'
                      : 'text-tejstitch-charcoal'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  {f.modeSuggest}
                </button>
              </div>
            </div>

            {tailorSelectMode === 'preferred' ? (
              <select
                id={`${studioType}-tailor`}
                aria-label={f.modePreferred}
                value={tailorId}
                onChange={(e) => setTailorId(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm focus:border-tejstitch-wine focus:outline-none"
              >
                <option value="">{tailors.length === 0 ? f.noTailorsMsg : f.useThisTailor}</option>
                {tailors.map((tlr) => (
                  <option key={tlr.id} value={tlr.id}>
                    {(locale === 'te' && tlr.display_name_te ? tlr.display_name_te : tlr.display_name)} •{' '}
                    {tlr.service_area} ({f.fromPrice} ₹{tlr.starting_price_inr})
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-stone-600">{f.suggestSubtitle}</p>
                {suggestedTailors.length === 0 ? (
                  <p className="text-xs text-stone-500">{f.noTailorsMsg}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {suggestedTailors.map((tlr) => {
                      const picked = tailorId === tlr.id;
                      const name = locale === 'te' && tlr.display_name_te ? tlr.display_name_te : tlr.display_name;
                      return (
                        <div
                          key={tlr.id}
                          className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                            picked
                              ? 'border-tejstitch-wine bg-[#FAF5EC] ring-1 ring-tejstitch-gold'
                              : 'border-tejstitch-beige bg-white'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-xs text-tejstitch-charcoal line-clamp-1">
                                {name}
                              </p>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 shrink-0">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {Number(tlr.rating_avg || 0).toFixed(1)}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-tejstitch-wine shrink-0" />
                              {tlr.service_area}, {tlr.city}
                            </p>
                            <p className="text-[11px] font-semibold text-tejstitch-wine">
                              {f.fromPrice} ₹{tlr.starting_price_inr} • {tlr.average_turnaround_days}{' '}
                              {f.daysTurnaround}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant={picked ? 'secondary' : 'outline'}
                            onClick={() => setTailorId(tlr.id)}
                          >
                            {picked ? f.selectedTailorTag : f.useThisTailor}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {selectedTailor && (
              <div className="p-3 rounded-xl bg-tejstitch-ivory border border-tejstitch-beige flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-stone-700">
                  <Badge variant="deepgreen">{f.verifiedArtisan}</Badge>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-tejstitch-wine" />
                    {selectedTailor.service_area}
                  </span>
                </div>
                <span className="font-semibold text-tejstitch-wine">
                  ₹{selectedTailor.starting_price_inr}+ • {f.tailorPriceHint}
                </span>
              </div>
            )}
          </div>

          {/* Completion Date, Budget, Private Upload & Extra Notes */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-tejstitch-wine">{f.customSectionTitle}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor={`${studioType}-due-date`}
                  className="text-xs font-semibold text-stone-700 flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5 text-tejstitch-wine" />
                  {f.preferredDueDate}
                </label>
                <input
                  id={`${studioType}-due-date`}
                  type="date"
                  min={todayIso}
                  value={preferredDueDate}
                  onChange={(e) => setPreferredDueDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={`${studioType}-budget`}
                  className="block text-xs font-semibold text-stone-700"
                >
                  {f.budgetRange}
                </label>
                <select
                  id={`${studioType}-budget`}
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
                >
                  <option value="₹400 – ₹600">{f.budgetUnder600}</option>
                  <option value="₹600 – ₹1,200">{f.budget600To1200}</option>
                  <option value="₹1,200 – ₹2,500">{f.budget1200To2500}</option>
                  <option value="₹2,500+">{f.budgetAbove2500}</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF5EC] border border-tejstitch-beige p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-stone-600 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                  {f.referencePrivacyNote}
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border border-tejstitch-wine bg-white text-tejstitch-wine text-xs font-semibold cursor-pointer hover:bg-tejstitch-cream">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? f.uploadingBtn : f.uploadPhotoBtn}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleUploadInspiration}
                  />
                </label>
              </div>

              {refUrls.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {refUrls.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <PrivateMediaImage
                        src={url}
                        alt={`Reference ${idx + 1}`}
                        className="h-16 w-16 rounded-xl object-cover border border-tejstitch-beige"
                      />
                      <button
                        type="button"
                        aria-label={f.removePhotoBtn}
                        onClick={() => setRefUrls((prev) => prev.filter((_, i) => i !== idx))}
                        className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-700 hover:underline"
                      >
                        <Trash2 className="w-3 h-3" />
                        {f.removePhotoBtn}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${studioType}-notes`}
                className="block text-xs font-semibold text-stone-700"
              >
                {f.specialInstructionsLabel}
              </label>
              <textarea
                id={`${studioType}-notes`}
                rows={2}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder={f.specialInstructionsPlaceholder}
                className="w-full rounded-xl border border-tejstitch-beige bg-white p-3 text-sm focus:border-tejstitch-wine focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm font-medium"
            >
              {errorMsg}{' '}
              {!user && (
                <Link href="/login" className="underline font-bold ml-1">
                  {f.signInLink}
                </Link>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {onRequestPrevStep && (
              <Button type="button" variant="outline" onClick={onRequestPrevStep}>
                {t.blouseStudio.prevStep}
              </Button>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
                <Sparkles className="w-5 h-5" />
                {submitting ? f.submittingBtn : f.submitBtn}
              </Button>
              {!user && (
                <Link href="/login" className="text-sm font-semibold text-tejstitch-wine underline">
                  {f.signInLink}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
