'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { en, TranslationDict } from './en';
import { te } from './te';

export type SupportedLocale = 'en' | 'te';

interface I18nContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  toggleLocale: () => void;
  t: TranslationDict;
}

const DICTIONARIES: Record<SupportedLocale, TranslationDict> = {
  en,
  te: te as unknown as TranslationDict,
};

const I18nContext = createContext<I18nContextValue>({
  locale: 'te',
  setLocale: () => {},
  toggleLocale: () => {},
  t: DICTIONARIES.te,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>('te');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tejstitch_locale');
      if (saved === 'en' || saved === 'te') {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = (next: SupportedLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem('tejstitch_locale', next);
    } catch {
      // Ignore storage access errors
    }
  };

  const toggleLocale = () => setLocale(locale === 'te' ? 'en' : 'te');

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t: DICTIONARIES[locale] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

const ORDER_STATUS_LABELS: Record<string, { en: string; te: string }> = {
  placed: { en: 'Placed', te: 'ఆర్డర్ నమోదైంది' },
  pending_payment: { en: 'Pending Payment', te: 'చెల్లింపు పెండింగ్' },
  payment_failed: { en: 'Payment Failed', te: 'చెల్లింపు విఫలమైంది' },
  payment_confirmed: { en: 'Payment Confirmed', te: 'చెల్లింపు ఖరారైంది' },
  payment_verified: { en: 'Payment Verified', te: 'చెల్లింపు ధృవీకరించబడింది' },
  order_confirmed: { en: 'Order Confirmed', te: 'ఆర్డర్ ఖరారైంది' },
  processing: { en: 'Processing', te: 'సిద్ధం చేస్తున్నాము' },
  requested: { en: 'Requested', te: 'అభ్యర్థన పంపబడింది' },
  quotation_sent: { en: 'Quotation Sent', te: 'ధర అంచనా పంపబడింది' },
  customer_approved: { en: 'Quotation Approved', te: 'కస్టమర్ అంగీకరించారు' },
  accepted: { en: 'Accepted', te: 'టైలర్ అంగీకరించారు' },
  tailor_accepted: { en: 'Tailor Accepted', te: 'టైలర్ అంగీకరించారు' },
  material_pending: { en: 'Waiting for Fabric', te: 'క్లాత్ కోసం వేచి ఉంది' },
  measurement_confirmed: { en: 'Measurements Confirmed', te: 'కొలతలు నిర్ధారించబడ్డాయి' },
  stitching_in_progress: { en: 'Stitching in Progress', te: 'కుట్టు పని జరుగుతోంది' },
  stitching_started: { en: 'Stitching Started', te: 'కుట్టు ప్రారంభమైంది' },
  stitching_completed: { en: 'Stitching Completed', te: 'కుట్టు పూర్తయింది' },
  quality_check: { en: 'Quality Check', te: 'నాణ్యత తనిఖీ' },
  quality_inspection: { en: 'Quality Check', te: 'నాణ్యత తనిఖీ' },
  pickup_scheduled: { en: 'Pickup Scheduled', te: 'పికప్ షెడ్యూల్ అయింది' },
  ready_for_pickup: { en: 'Ready for Pickup', te: 'పికప్‌కు సిద్ధం' },
  assigned: { en: 'Assigned', te: 'కేటాయించబడింది' },
  arrived_pickup: { en: 'Arrived at Pickup', te: 'పికప్ వద్దకు చేరుకున్నారు' },
  picked_up: { en: 'Picked Up', te: 'పికప్ చేయబడింది' },
  out_for_delivery: { en: 'Out for Delivery', te: 'డెలివరీ కోసం బయలుదేరింది' },
  arrived_destination: { en: 'Arrived at Destination', te: 'గమ్యస్థానానికి చేరుకున్నారు' },
  delivered: { en: 'Delivered', te: 'డెలివరీ పూర్తయింది' },
  completed: { en: 'Completed', te: 'పూర్తయింది' },
  rejected: { en: 'Rejected', te: 'తిరస్కరించబడింది' },
  cancelled: { en: 'Cancelled', te: 'రద్దు చేయబడింది' },
  refund_initiated: { en: 'Refund Initiated', te: 'వాపసు ప్రారంభమైంది' },
  refunded: { en: 'Refunded', te: 'డబ్బు వాపసు చేయబడింది' },
  alteration_requested: { en: 'Alteration Requested', te: 'ఆల్టరేషన్ అభ్యర్థన' },
  failed_delivery: { en: 'Delivery Failed', te: 'డెలివరీ విఫలమైంది' },
  verified: { en: 'Verified', te: 'ధృవీకరించబడింది' },
  pending: { en: 'Pending Review', te: 'సమీక్షలో ఉంది' },
  suspended: { en: 'Suspended', te: 'సస్పెండ్ చేయబడింది' },
  customer: { en: 'Customer', te: 'కస్టమర్' },
  tailor: { en: 'Tailor', te: 'టైలర్' },
  boutique: { en: 'Boutique', te: 'బొటిక్' },
  delivery_agent: { en: 'Delivery Partner', te: 'డెలివరీ భాగస్వామి' },
  admin: { en: 'Admin', te: 'అడ్మిన్' },
  self: { en: 'Self Measured', te: 'స్వయంగా కొలిచినది' },
  sample_garment: { en: 'Sample Garment', te: 'శాంపిల్ డ్రెస్' },
  home_assisted: { en: 'Home Assisted', te: 'ఇంటి వద్ద సహాయం' },
  paid: { en: 'Paid', te: 'చెల్లించబడింది' },
  sent: { en: 'Sent', te: 'పంపబడింది' },
  skipped_no_consent: { en: 'Opted Out', te: 'అంగీకారం లేదు' },
};

const REGIONAL_TRADITIONS: Record<string, string> = {
  Mangalagiri: 'మంగళగిరి',
  Uppada: 'ఉప్పాడ',
  Gadwal: 'గద్వాల్',
  Venkatagiri: 'వెంకటగిరి',
  Kalamkari: 'కలంకారీ',
  Ikat: 'ఇక్కత్',
  Banarasi: 'బనారసీ',
  Kanchipuram: 'కంచి పట్టు',
  Chikankari: 'చికన్‌కారీ',
  'Other Regional': 'ఇతర ప్రాంతీయ నేత',
  'Bridal & Festive': 'పెళ్లి & పండుగ ప్రత్యేకం',
};

export function translateRegionalTradition(tradition: string, locale: SupportedLocale): string {
  if (locale !== 'te') return tradition;
  return REGIONAL_TRADITIONS[tradition] || tradition;
}

export function translateOrderStatus(status: string, locale: SupportedLocale): string {
  const hit = ORDER_STATUS_LABELS[status];
  if (hit) return hit[locale];
  return status.replace(/_/g, ' ');
}

export function formatDateLocalized(dateInput: string | Date, locale: SupportedLocale): string {
  const dt = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(dt.getTime())) return String(dateInput);
  return dt.toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
