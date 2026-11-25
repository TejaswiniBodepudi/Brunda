'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';

export default function TermsPage() {
  const { locale } = useI18n();

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {locale === 'te' ? 'నిబంధనలు & షరతులు (Terms & Conditions)' : 'Terms & Conditions'}
        </h1>
        <Card className="p-6 sm:p-8 space-y-5 bg-white text-sm sm:text-base text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">1. Marketplace Role</h2>
            <p>
              TEJSTITCH connects customers with independent verified tailors, Self-Help Groups (SHGs), boutique
              partners, and delivery agents starting in Guntur, Andhra Pradesh.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">2. Custom Stitching & Alterations</h2>
            <p>
              Custom-stitched garments are tailored to the measurements you confirm before stitching begins. Minor
              alteration requests are supported within the eligible post-delivery window defined per service.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">3. Cancellations & Refunds</h2>
            <p>
              Orders may be cancelled prior to cutting/stitching start. Once tailoring has begun, cancellation and
              refund eligibility follow the order status policy enforced by the backend platform.
            </p>
          </section>
        </Card>
      </div>
    </PublicShell>
  );
}
