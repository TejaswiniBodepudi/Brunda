'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone, Scissors } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function SiteFooter() {
  const { t, locale } = useI18n();

  return (
    <footer className="bg-tejstitch-charcoal text-tejstitch-cream border-t border-tejstitch-wine/30 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-tejstitch-wine text-white flex items-center justify-center">
              <Scissors className="w-5 h-5" />
            </span>
            <span className="font-editorial text-2xl font-bold text-white">{t.brand.name}</span>
          </div>
          <p className="text-sm text-stone-300 leading-relaxed">{t.brand.tagline}</p>
          <p className="text-xs text-tejstitch-rose flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            {locale === 'te' ? 'బ్రోడిపేట & అరండల్‌పేట, గుంటూరు, AP 522002' : 'Brodipet & Arundalpet, Guntur, AP 522002'}
          </p>
        </div>

        {/* Marketplace */}
        <div className="space-y-3">
          <h3 className="font-editorial text-base font-bold text-white">
            {locale === 'te' ? 'మార్కెట్‌ప్లేస్' : 'Marketplace'}
          </h3>
          <ul className="space-y-2 text-sm text-stone-300">
            <li>
              <Link href="/tailors" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.tailors}
              </Link>
            </li>
            <li>
              <Link href="/boutique" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.boutique}
              </Link>
            </li>
            <li>
              <Link href="/boutiques" className="hover:text-tejstitch-goldLight transition-colors">
                {locale === 'te' ? 'స్థానిక బొటిక్‌లు' : 'Local Boutiques'}
              </Link>
            </li>
            <li>
              <Link href="/studios" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.studios}
              </Link>
            </li>
            <li>
              <Link href="/fabrics" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.fabrics}
              </Link>
            </li>
            <li>
              <Link href="/how-it-works" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.howItWorks}
              </Link>
            </li>
            <li>
              <Link href="/partners" className="hover:text-tejstitch-goldLight transition-colors">
                {t.nav.partners}
              </Link>
            </li>
          </ul>
        </div>

        {/* Company & Help */}
        <div className="space-y-3">
          <h3 className="font-editorial text-base font-bold text-white">
            {locale === 'te' ? 'సహాయం & సమాచారం' : 'Company & Support'}
          </h3>
          <ul className="space-y-2 text-sm text-stone-300">
            <li>
              <Link href="/about" className="hover:text-tejstitch-rose transition-colors">
                {t.nav.about}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-tejstitch-rose transition-colors">
                {t.nav.faq}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-tejstitch-rose transition-colors">
                {t.nav.contact}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-tejstitch-rose transition-colors">
                {locale === 'te' ? 'గోప్యతా విధానం' : 'Privacy Policy'}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-tejstitch-rose transition-colors">
                {locale === 'te' ? 'నిబంధనలు & షరతులు' : 'Terms & Conditions'}
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-3">
          <h3 className="font-editorial text-base font-bold text-white">
            {locale === 'te' ? 'గుంటూరు సపోర్ట్ డెస్క్' : 'Guntur Support Desk'}
          </h3>
          <ul className="space-y-2.5 text-sm text-stone-300">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-tejstitch-rose shrink-0" />
              <span>+91 863-000-0000 ({t.common.footerHours})</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-tejstitch-rose shrink-0" />
              <span>support@tejstitch.in</span>
            </li>
            <li className="pt-2 text-xs text-stone-400">
              <Link href="/prototype" className="underline hover:text-stone-200">
                {t.common.designPreview}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800 py-4 px-4 text-center text-xs text-stone-400">
        © {new Date().getFullYear()} TEJSTITCH • {t.common.footerCopyright}
      </div>
    </footer>
  );
}
