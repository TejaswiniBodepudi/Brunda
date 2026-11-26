'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MapPin,
  Ruler,
  Scissors,
  Sparkles,
  Upload,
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
  { id: 'saree-running', en: 'Own Saree Running Piece / Lining Silk', te: 'స్వంత చీర బ్లౌజ్ పీస్ / లైనింగ్ సిల్క్' },
  { id: 'mangalagiri-silk-cotton', en: 'Mangalagiri Silk Cotton', te: 'మంగళగిరి పట్టు కాటన్' },
  { id: 'kanjeevaram-brocade', en: 'Mulberry / Kanjeevaram Brocade', te: 'మల్బరీ / కంజీవరం బ్రొకేడ్' },
  { id: 'uppada-pattu', en: 'Uppada Pattu & Tissue Silk', te: 'ఉప్పాడ పట్టు & టిష్యూ సిల్క్' },
  { id: 'kalamkari-cotton', en: 'Kalamkari Hand-Block Cotton', te: 'కలంకారీ కాటన్' },
  { id: 'raw-silk-velvet', en: 'Raw Silk / Bridal Velvet', te: 'రా సిల్క్ / వెల్వెట్' },
];

export function formatStudioOrderConfirmation(
  order: OrderRecord,
  locale: 'en' | 'te',
  onReset: () => void
) {
  return (
    <Card className="p-6 sm:p-8 bg-[#FAF5EC] border-2 border-tejstitch-gold/40 space-y-4">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-full bg-[#E9F3EF] text-[#1B4D3E] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-tejstitch-gold">
            {locale === 'te' ? 'టైలర్‌కు అభ్యర్థన పంపబడింది' : 'Custom Request Sent to Tailor'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-tejstitch-wine mt-0.5">
            {order.order_number}
          </h3>
          <p className="text-sm text-stone-700 mt-1">
            {locale === 'te'
              ? `మీ ${order.garment_type} డిజైన్ వివరాలు ${order.tailor_name || 'టైలర్'} కు అందాయి. త్వరలో ధర అంచనా (కొటేషన్) పంపబడుతుంది.`
              : `Your ${order.garment_type} specifications were delivered to ${order.tailor_name || 'your selected tailor'}. You will receive their formal quotation shortly.`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/dashboard/customer">
          <Button variant="primary">
            <Scissors className="w-4 h-4" />
            {locale === 'te' ? 'నా ఆర్డర్లను ట్రాక్ చేయండి' : 'Track in Customer Dashboard'}
          </Button>
        </Link>
        <Button variant="outline" onClick={onReset}>
          {locale === 'te' ? 'మరొక డిజైన్ ప్రారంభించండి' : 'Create Another Design'}
        </Button>
      </div>
    </Card>
  );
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
  quickMeasurementFields: Array<{ key: string; labelEn: string; labelTe: string; placeholder: string }>;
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
}: StudioFulfillmentPanelProps) {
  const { user } = useAuth();
  const { locale } = useI18n();

  const [tailorId, setTailorId] = useState(preselectedTailorId || '');
  const [measurementId, setMeasurementId] = useState('');
  const [addressId, setAddressId] = useState('');
  const [pickupSlot, setPickupSlot] = useState('Morning (10 AM - 1 PM)');
  const [extraNotes, setExtraNotes] = useState('');
  const [refUrls, setRefUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // Inline quick measurement option
  const [useInlineMeasurements, setUseInlineMeasurements] = useState(false);
  const [quickMetrics, setQuickMetrics] = useState<Record<string, string>>({});
  const [saveProfileForLater, setSaveProfileForLater] = useState(true);
  const [profileTitle, setProfileTitle] = useState(
    studioType === 'blouse' ? 'My Studio Blouse Fit' : 'My Custom Outfit Fit'
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedTailorId && tailors.some((t) => t.id === preselectedTailorId)) {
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

  const selectedTailor = tailors.find((t) => t.id === tailorId) || null;

  const handleUploadInspiration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setErrorMsg(
        locale === 'te'
          ? 'ఫోటో అప్‌లోడ్ చేయడానికి దయచేసి కస్టమర్‌గా లాగిన్ అవ్వండి.'
          : 'Please sign in as a customer to upload private inspiration photos.'
      );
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
      setErrorMsg(locale === 'te' ? 'ఫోటో అప్‌లోడ్ విఫలమైంది.' : 'Image upload failed (JPEG/PNG/WEBP under 5MB).');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg(
        locale === 'te'
          ? 'మీ డిజైన్‌ను టైలర్‌కు పంపడానికి ముందు కస్టమర్ ఖాతాతో లాగిన్ అవ్వండి.'
          : 'Please sign in as a customer to submit your custom stitching request to a verified tailor.'
      );
      return;
    }
    if (user.role !== 'customer') {
      setErrorMsg(
        locale === 'te'
          ? 'ఆర్డర్లు పంపడానికి కస్టమర్ ఖాతా అవసరం.'
          : 'Custom stitching requests can only be submitted from a Customer account.'
      );
      return;
    }
    if (!tailorId || !selectedTailor) {
      setErrorMsg(locale === 'te' ? 'దయచేసి ఒక టైలర్‌ను ఎంచుకోండి.' : 'Please select a verified tailor.');
      return;
    }

    setSubmitting(true);
    try {
      let attachedMeasurementId = measurementId;
      const enteredMetrics = quickMeasurementFields
        .filter((f) => Number(quickMetrics[f.key]) > 0)
        .map((f) => ({
          metric_key: f.key,
          label_en: f.labelEn,
          label_te: f.labelTe,
          value: String(Number(quickMetrics[f.key])),
        }));

      if (useInlineMeasurements && enteredMetrics.length > 0 && saveProfileForLater) {
        const createdProfile = await createMeasurementProfile({
          profile_name: profileTitle.trim() || garmentLabel,
          garment_type: garmentLabel,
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
          ? `\nInline Measurements (inches): ${enteredMetrics.map((m) => `${m.label_en}=${m.value}"`).join(', ')}`
          : '';

      const combinedNotes = `${specSummaryText}${inlineMetricsText}${extraNotes.trim() ? `\nCustomer Notes: ${extraNotes.trim()}` : ''}`;

      const order = await createStitchingOrder({
        order_type: 'custom_stitching',
        garment_type: garmentLabel,
        tailor: tailorId,
        measurement_profile: useInlineMeasurements && !saveProfileForLater ? undefined : attachedMeasurementId || undefined,
        pickup_address: addressId || undefined,
        delivery_address: addressId || undefined,
        city: selectedTailor.city || user.city || 'Guntur',
        scheduled_pickup_slot: pickupSlot,
        customer_instructions: combinedNotes,
        reference_image_urls: refUrls,
        items: [
          {
            item_title: garmentLabel,
            quantity: 1,
            unit_price_inr: selectedTailor.starting_price_inr || '450.00',
            customization_spec: {
              ...customizationSpec,
              inline_measurements: enteredMetrics,
            },
          },
        ],
      });
      onSuccessOrder(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : locale === 'te'
          ? 'అభ్యర్థన పంపడంలో లోపం జరిగింది.'
          : 'Could not submit request. Please review details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pt-4 border-t border-tejstitch-beige">
      {/* Tailor Selector */}
      <div className="space-y-2">
        <label htmlFor={`${studioType}-tailor`} className="block text-sm font-bold text-tejstitch-wine">
          {locale === 'te' ? '1. ధృవీకరించబడిన టైలర్‌ను ఎంచుకోండి' : '1. Choose a Verified Tailor for Quotation'}
        </label>
        <select
          id={`${studioType}-tailor`}
          value={tailorId}
          onChange={(e) => setTailorId(e.target.value)}
          className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm focus:border-tejstitch-wine focus:outline-none"
        >
          <option value="">{locale === 'te' ? 'టైలర్‌ను ఎంచుకోండి...' : 'Select tailor...'}</option>
          {tailors.map((t) => (
            <option key={t.id} value={t.id}>
              {(locale === 'te' && t.display_name_te ? t.display_name_te : t.display_name)} • {t.service_area} ({locale === 'te' ? 'ప్రారంభ ధర' : 'from'} ₹{t.starting_price_inr})
            </option>
          ))}
        </select>

        {selectedTailor && (
          <div className="p-3 rounded-xl bg-tejstitch-ivory border border-tejstitch-beige flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-stone-700">
              <Badge variant="deepgreen">
                {locale === 'te' ? 'ధృవీకరించబడిన టైలర్' : 'Verified Artisan'}
              </Badge>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-tejstitch-wine" />
                {selectedTailor.service_area}
              </span>
            </div>
            <span className="font-semibold text-tejstitch-wine">
              {locale === 'te'
                ? `ప్రారంభ సూచన: ₹${selectedTailor.starting_price_inr} (టైలర్ తుది ధర పంపుతారు)`
                : `Tailor Reference: ₹${selectedTailor.starting_price_inr}+ (final quote sent by tailor)`}
            </span>
          </div>
        )}
      </div>

      {/* Measurements & Address */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-tejstitch-wine flex items-center gap-1.5">
            <Ruler className="w-4 h-4" />
            {locale === 'te' ? '2. మీ కొలతలు' : '2. Measurements'}
          </span>
          <button
            type="button"
            onClick={() => setUseInlineMeasurements((prev) => !prev)}
            className="text-xs font-semibold text-tejstitch-burgundy underline"
          >
            {useInlineMeasurements
              ? locale === 'te'
                ? 'భద్రపరిచిన కొలతలు ఎంచుకోండి'
                : 'Use saved measurement profile'
              : locale === 'te'
              ? 'ఇక్కడే కొత్త కొలతలు నమోదు చేయండి'
              : 'Enter measurements here'}
          </button>
        </div>

        {!useInlineMeasurements ? (
          <select
            aria-label={locale === 'te' ? 'భద్రపరిచిన కొలతలు' : 'Saved Measurement Profile'}
            value={measurementId}
            onChange={(e) => setMeasurementId(e.target.value)}
            className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
          >
            <option value="">
              {locale === 'te'
                ? 'శాంపిల్ డ్రెస్ / ఇంటి వద్ద కొలతల కోసం పికప్'
                : 'Send sample garment / Doorstep measurement'}
            </option>
            {measurements.map((m) => (
              <option key={m.id} value={m.id}>
                {m.profile_name} ({m.garment_type} • {m.values.length} metrics)
              </option>
            ))}
          </select>
        ) : (
          <div className="p-4 rounded-2xl bg-tejstitch-ivory border border-tejstitch-beige space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {quickMeasurementFields.map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    {locale === 'te' ? field.labelTe : field.labelEn} (in)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    placeholder={field.placeholder}
                    value={quickMetrics[field.key] || ''}
                    onChange={(e) => setQuickMetrics((prev) => ({ ...prev, [field.key]: e.target.value }))}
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
                  {locale === 'te' ? 'నా ప్రొఫైల్‌లో కొలతలు సేవ్ చేయండి' : 'Save measurements to my profile'}
                </label>
                {saveProfileForLater && (
                  <input
                    type="text"
                    value={profileTitle}
                    onChange={(e) => setProfileTitle(e.target.value)}
                    placeholder={locale === 'te' ? 'కొలతల పేరు (ఉదా: నా బ్లౌజ్)' : 'Measurement profile name'}
                    className="min-h-[36px] rounded-lg border border-tejstitch-beige bg-white px-2.5 text-xs"
                  />
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor={`${studioType}-addr`} className="block text-xs font-semibold text-stone-700">
              {locale === 'te' ? 'పికప్ & డెలివరీ చిరునామా' : 'Pickup & Delivery Address'}
            </label>
            <select
              id={`${studioType}-addr`}
              value={addressId}
              onChange={(e) => setAddressId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
            >
              <option value="">
                {addresses.length === 0
                  ? locale === 'te'
                    ? 'చిరునామా తర్వాత జోడించండి'
                    : 'No saved address yet (optional)'
                  : locale === 'te'
                  ? 'చిరునామా ఎంచుకోండి...'
                  : 'Choose address...'}
              </option>
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}: {a.line1}, {a.city}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor={`${studioType}-slot`} className="block text-xs font-semibold text-stone-700">
              {locale === 'te' ? 'అనుకూల సమయం' : 'Preferred Pickup / Visit Slot'}
            </label>
            <select
              id={`${studioType}-slot`}
              value={pickupSlot}
              onChange={(e) => setPickupSlot(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige bg-white px-3 text-sm"
            >
              <option value="Morning (10 AM - 1 PM)">
                {locale === 'te' ? 'ఉదయం (10 AM – 1 PM)' : 'Morning (10 AM – 1 PM)'}
              </option>
              <option value="Afternoon (2 PM - 5 PM)">
                {locale === 'te' ? 'మధ్యాహ్నం (2 PM – 5 PM)' : 'Afternoon (2 PM – 5 PM)'}
              </option>
              <option value="Evening (5 PM - 8 PM)">
                {locale === 'te' ? 'సాయంత్రం (5 PM – 8 PM)' : 'Evening (5 PM – 8 PM)'}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Private Reference Upload & Extra Notes */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-sm font-bold text-tejstitch-wine">
            {locale === 'te' ? '3. డిజైన్ ఫోటో & అదనపు సూచనలు' : '3. Inspiration Photo & Extra Notes'}
          </label>
          <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-tejstitch-wine text-tejstitch-wine text-xs font-semibold cursor-pointer hover:bg-tejstitch-cream">
            <Upload className="w-3.5 h-3.5" />
            <span>
              {uploading
                ? locale === 'te'
                  ? 'అప్‌లోడ్ అవుతోంది...'
                  : 'Uploading...'
                : locale === 'te'
                ? 'డిజైన్ ఫోటో జోడించండి'
                : 'Upload Inspiration Photo'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleUploadInspiration}
            />
          </label>
        </div>

        {refUrls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {refUrls.map((url, idx) => (
              <PrivateMediaImage
                key={idx}
                src={url}
                alt={`Reference ${idx + 1}`}
                className="h-16 w-16 rounded-xl object-cover border border-tejstitch-beige"
              />
            ))}
          </div>
        )}

        <textarea
          rows={2}
          value={extraNotes}
          onChange={(e) => setExtraNotes(e.target.value)}
          placeholder={
            locale === 'te'
              ? 'ఉదా: చీర అంచులాగే చేతుల దగ్గర కుట్టాలి, పాడ్లు వద్దు / కావాలి...'
              : 'Optional: Padded / non-padded, saree border attachment on sleeves, tassels colour...'
          }
          className="w-full rounded-xl border border-tejstitch-beige bg-white p-3 text-sm focus:border-tejstitch-wine focus:outline-none"
        />
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm font-medium">
          {errorMsg}{' '}
          {!user && (
            <Link href="/login" className="underline font-bold ml-1">
              {locale === 'te' ? 'ఇక్కడ లాగిన్ చేయండి' : 'Sign in here'}
            </Link>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          <Sparkles className="w-5 h-5" />
          {submitting
            ? locale === 'te'
              ? 'పంపబడుతోంది...'
              : 'Sending Request...'
            : locale === 'te'
            ? 'టైలర్‌కు కొటేషన్ అభ్యర్థన పంపండి'
            : 'Send Custom Quotation Request'}
        </Button>
        {!user && (
          <Link href="/login" className="text-sm font-semibold text-tejstitch-wine underline">
            {locale === 'te' ? 'కొటేషన్ పంపడానికి లాగిన్ అవ్వండి' : 'Sign in to submit to tailor'}
          </Link>
        )}
      </div>
    </form>
  );
}
