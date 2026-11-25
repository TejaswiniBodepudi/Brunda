'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { CartDrawerV2 } from './CartDrawerV2';
import { useCart } from '@/lib/cart/CartContext';

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-tejstitch-cream text-tejstitch-charcoal overflow-x-hidden">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <CartDrawerV2 />
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-tejstitch-wine text-white px-4 py-3 text-sm font-semibold shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-tejstitch-rose shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
