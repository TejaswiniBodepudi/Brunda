'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function LanguageToggle() {
  const { locale, toggleLocale } = useI18n();

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label="Switch language between Telugu and English"
      className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-full border border-tejstitch-rose bg-white text-tejstitch-wine font-semibold text-sm hover:bg-tejstitch-cream transition-colors"
    >
      <Globe className="w-4 h-4 shrink-0" />
      <span>{locale === 'te' ? 'తెలుగు → EN' : 'English → తెలుగు'}</span>
    </button>
  );
}
