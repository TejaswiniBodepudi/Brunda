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
