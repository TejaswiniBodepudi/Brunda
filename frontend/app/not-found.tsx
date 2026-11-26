'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF5EC] text-[#252225] p-6 text-center space-y-4">
      <h1 className="font-editorial text-3xl font-bold text-tejstitch-wine">{t.common.pageNotFound}</h1>
      <p className="text-sm text-stone-600 max-w-sm">{t.common.pageNotFoundDesc}</p>
      <Link
        href="/"
        className="px-6 py-2.5 bg-tejstitch-wine text-white text-sm font-bold rounded-xl shadow hover:bg-tejstitch-burgundy transition-colors"
      >
        {t.common.returnHome}
      </Link>
    </div>
  );
}
