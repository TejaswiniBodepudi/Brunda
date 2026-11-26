'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Scissors,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { ProductItem, ProductVariantItem } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';

interface ProductQuickViewModalProps {
  product: ProductItem | null;
  onClose: () => void;
}

export function ProductQuickViewModal({ product, onClose }: ProductQuickViewModalProps) {
  const { t, locale } = useI18n();
  const { addToCart, toggleWishlist, isWishlisted, openDrawer } = useCart();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariantItem | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    setSelectedVariant(product.variants[0] || null);
    const primary =
      product.images.find((i) => i.is_primary)?.image_url || product.images[0]?.image_url || '';
    setActiveImage(primary);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const title = locale === 'te' && product.name_te ? product.name_te : product.name;
  const activePrice = Number(selectedVariant?.price_override_inr || product.price_inr || 0);
  const wishlisted = isWishlisted(product.id);
  const inStock = selectedVariant
    ? selectedVariant.stock_quantity > 0
    : (product.variants || []).length === 0 || product.variants.some((v) => v.stock_quantity > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FAF5EC] border border-tejstitch-gold/40 shadow-2xl p-5 sm:p-7 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white border border-tejstitch-beige text-tejstitch-charcoal flex items-center justify-center hover:bg-tejstitch-beige/60 z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Images */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="h-72 rounded-2xl overflow-hidden bg-white border border-tejstitch-beige">
              <SafeImage src={activeImage} alt={title} priority className="w-full h-full object-top" />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img.image_url)}
                    className={`h-14 w-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                      activeImage === img.image_url ? 'border-tejstitch-wine' : 'border-tejstitch-beige'
                    }`}
                  >
                    <SafeImage src={img.image_url} alt={img.alt_text || title} className="w-full h-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Variants */}
          <div className="md:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-1.5 pr-10">
              <Badge variant="beige">{product.boutique_name}</Badge>
              {product.is_handloom_verified ? (
                <Badge variant="deepgreen">
                  <CheckCircle2 className="w-3 h-3" />
                  {locale === 'te' ? 'ధృవీకరించబడిన హ్యాండ్లూమ్' : 'Verified Handloom'}
                </Badge>
              ) : product.regional_tradition ? (
                <Badge variant="gold">{product.regional_tradition}</Badge>
              ) : null}
              {product.occasion && <Badge variant="terracotta">{product.occasion}</Badge>}
            </div>

            <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{title}</h2>

            <div className="flex items-center gap-3 text-xs text-stone-600">
              <span className="inline-flex items-center gap-1 font-bold text-tejstitch-charcoal">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {Number(product.rating_avg || 0).toFixed(1)} ({product.reviews_count})
              </span>
              <span>•</span>
              <span>{product.city}</span>
              {product.fabric && (
                <>
                  <span>•</span>
                  <span>{product.fabric}</span>
                </>
              )}
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-bold text-tejstitch-wine">₹{activePrice}</span>
              {product.compare_at_price_inr && (
                <span className="text-sm text-stone-400 line-through">₹{product.compare_at_price_inr}</span>
              )}
            </div>

            {product.description && (
              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed line-clamp-3">
                {product.description}
              </p>
            )}

            {product.variants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-tejstitch-charcoal">
                  {locale === 'te' ? 'సైజు & రంగు:' : 'Select Variant:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                          active
                            ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                            : 'bg-white text-tejstitch-charcoal border-tejstitch-beige'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-stone-300"
                          style={{ backgroundColor: v.color_hex }}
                        />
                        <span>
                          {v.size} • {v.color_name}
                        </span>
                        <span className={active ? 'text-tejstitch-goldLight' : 'text-stone-500'}>
                          ({v.stock_quantity > 0 ? `${v.stock_quantity}` : locale === 'te' ? 'లేదు' : 'Out'})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button
                className="flex-1 whitespace-nowrap"
                disabled={!inStock}
                onClick={() => {
                  addToCart(product, selectedVariant, 1);
                  onClose();
                  openDrawer();
                }}
              >
                <ShoppingBag className="w-4 h-4" />
                {inStock
                  ? t.boutiquePage.addToBag
                  : locale === 'te'
                  ? 'స్టాక్ లేదు'
                  : 'Out of Stock'}
              </Button>
              <Button
                variant="outline"
                onClick={() => toggleWishlist(product.id, title)}
                aria-label={wishlisted ? t.boutiquePage.savedWishlist : t.boutiquePage.saveWishlist}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-tejstitch-wine text-tejstitch-wine' : ''}`} />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-tejstitch-beige text-xs">
              {product.supports_custom_stitch ? (
                <Link
                  href={`/studios?tab=blouse&fabric=${encodeURIComponent(product.fabric || product.name)}`}
                  className="inline-flex items-center gap-1 font-semibold text-tejstitch-terracotta hover:underline"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  {locale === 'te' ? 'కస్టమ్ కుట్టు అందుబాటులో' : 'Custom Stitch with Tailor'}
                </Link>
              ) : (
                <span />
              )}
              <Link
                href={`/boutique/${product.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-bold text-tejstitch-wine hover:underline"
              >
                {locale === 'te' ? 'పూర్తి వివరాలు చూడండి' : 'View Full Details'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
