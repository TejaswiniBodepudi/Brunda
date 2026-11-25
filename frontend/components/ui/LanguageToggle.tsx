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
      className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-full border border-tejstitch-rose bg-white text-tejstitch-wine font-semibold text-xs sm:text-sm hover:bg-tejstitch-cream transition-colors whitespace-nowrap shrink-0"
    >
      <Globe className="w-4 h-4 shrink-0" />
      <span className="sm:hidden">{locale === 'te' ? 'తె/EN' : 'EN/తె'}</span>
      <span className="hidden sm:inline">{locale === 'te' ? 'తెలుగు → EN' : 'English → తెలుగు'}</span>
    </button>
  );
}
