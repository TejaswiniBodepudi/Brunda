'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/lib/cart/CartContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';

export function CartDrawerV2() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    subtotal,
    deliveryFee,
    total,
    syncedWithServer,
    stockIssues,
  } = useCart();
  const { user } = useAuth();
  const { locale } = useI18n();

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="w-full max-w-md bg-tejstitch-cream h-full flex flex-col shadow-2xl border-l border-tejstitch-beige">
        <div className="px-5 py-4 bg-white border-b border-tejstitch-beige flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-tejstitch-wine font-editorial text-xl font-bold">
              <ShoppingBag className="w-5 h-5" />
              <span>{locale === 'te' ? 'మీ షాపింగ్ బ్యాగ్' : 'Your Shopping Bag'}</span>
            </div>
            {syncedWithServer && (
              <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3 h-3" /> Synced with Django account
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="h-10 w-10 rounded-full bg-tejstitch-beige/60 hover:bg-tejstitch-beige flex items-center justify-center text-tejstitch-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {stockIssues.length > 0 && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <AlertCircle className="w-4 h-4 shrink-0" /> Stock Notice
              </p>
              {stockIssues.map((s) => (
                <p key={s.cart_item_id}>
                  {s.product_name}: {s.reason}
                </p>
              ))}
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <ShoppingBag className="w-12 h-12 text-tejstitch-rose mx-auto" />
              <p className="font-editorial text-xl font-bold text-tejstitch-charcoal">
                {locale === 'te' ? 'మీ బ్యాగ్ ఖాళీగా ఉంది' : 'Your bag is empty'}
              </p>
              <Link href="/boutique" onClick={closeDrawer}>
                <Button variant="primary">{locale === 'te' ? 'బొటిక్ చూడండి' : 'Browse Boutique'}</Button>
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const primaryImg =
                item.product.images?.find((i) => i.is_primary)?.image_url || item.product.images?.[0]?.image_url;
              return (
                <div
                  key={item.key}
                  className="bg-white rounded-2xl border border-tejstitch-beige p-3.5 flex gap-3.5 items-center"
                >
                  <SafeImage
                    src={primaryImg}
                    alt={item.product.name}
                    className="w-20 h-20 rounded-xl shrink-0 bg-tejstitch-beige"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-tejstitch-charcoal truncate">
                      {locale === 'te' && item.product.name_te ? item.product.name_te : item.product.name}
                    </p>
                    {item.variant && (
                      <p className="text-xs text-stone-500">
                        {item.variant.size} • {item.variant.color_name}
                      </p>
                    )}
                    <p className="text-sm font-bold text-tejstitch-wine mt-1">₹{item.unitPrice}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="h-8 w-8 rounded-lg border border-tejstitch-beige flex items-center justify-center hover:bg-tejstitch-cream"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold px-2">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="h-8 w-8 rounded-lg border border-tejstitch-beige flex items-center justify-center hover:bg-tejstitch-cream"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(item.key)}
                        className="ml-auto text-stone-400 hover:text-red-700 p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-tejstitch-beige space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>{locale === 'te' ? 'వస్తువుల మొత్తం' : 'Subtotal'}</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>{locale === 'te' ? 'డెలివరీ ఛార్జీ' : 'Delivery'}</span>
                <span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-1 border-t border-tejstitch-beige">
                <span>{locale === 'te' ? 'చెల్లించాల్సిన మొత్తం' : 'Total Payable'}</span>
                <span className="text-tejstitch-wine text-xl">₹{total.toFixed(2)}</span>
              </div>
            </div>
            <Link href={user ? '/checkout' : '/login'} onClick={closeDrawer}>
              <Button className="w-full" variant="primary" disabled={stockIssues.length > 0}>
                {user
                  ? locale === 'te'
                    ? 'చెకౌట్‌కు వెళ్లండి'
                    : 'Proceed to Checkout'
                  : locale === 'te'
                    ? 'చెకౌట్ కోసం లాగిన్ అవ్వండి'
                    : 'Sign In to Checkout'}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
