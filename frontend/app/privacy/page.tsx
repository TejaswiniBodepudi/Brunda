'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';

export default function PrivacyPolicyPage() {
  const { locale } = useI18n();

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {locale === 'te' ? 'గోప్యతా విధానం (Privacy Policy)' : 'Privacy Policy'}
        </h1>
        <Card className="p-6 sm:p-8 space-y-5 bg-white text-sm sm:text-base text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">1. Protection of Measurements & Photos</h2>
            <p>
              Customer body measurements, fit profiles, addresses, and uploaded reference garment photos are treated as
              private personal data. They are never publicly visible and are accessible only to you, authorized support
              administrators, and the verified tailor assigned to your order.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">2. Payment Security</h2>
            <p>
              TEJSTITCH never stores credit/debit card numbers or UPI PINs. Online payments are processed via verified
              payment gateway workflows only after server-side confirmation.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-lg text-tejstitch-charcoal">3. Partner Verification Documents</h2>
            <p>
              Verification documents submitted by tailors, SHG clusters, boutiques, and delivery partners are restricted
              to platform verification review and audit logging.
            </p>
          </section>
        </Card>
      </div>
    </PublicShell>
  );
}
