'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Heart, Info, ShoppingBag, Star } from 'lucide-react';
import { fetchProducts, ProductItem, ProductVariantItem } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const { addToCart, toggleWishlist, isWishlisted, openDrawer } = useCart();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantItem | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchProducts();
      const found = list.find((p) => p.id === params.id || p.slug === params.id) || null;
      setProduct(found);
      if (found) {
        setSelectedVariant(found.variants[0] || null);
        const primary = found.images.find((i) => i.is_primary)?.image_url || found.images[0]?.image_url || '';
        setActiveImage(primary);
      }
    } catch {
      setError(t.network.backendUnavailable);
    } finally {
      setLoading(false);
    }
  }, [params.id, t.network.backendUnavailable]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const title = product ? (locale === 'te' && product.name_te ? product.name_te : product.name) : '';
  const activePrice = Number(selectedVariant?.price_override_inr || product?.price_inr || 0);

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <Link
          href="/boutique"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tejstitch-wine hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.nav.boutique}
        </Link>

        {loading ? (
          <LoadingSkeletonGrid count={2} />
        ) : error ? (
          <ErrorStateCard
            title={locale === 'te' ? 'వివరాలు లోడ్ కాలేదు' : 'Unable to load product'}
            message={error}
            onRetry={loadProduct}
            retryLabel={t.network.retry}
          />
        ) : !product ? (
          <EmptyStateCard
            title={t.boutiquePage.emptyTitle}
            body={t.boutiquePage.emptyBody}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Gallery */}
            <div className="lg:col-span-6 space-y-3">
              <div className="h-[420px] rounded-3xl overflow-hidden border border-tejstitch-beige bg-white">
                <SafeImage src={activeImage} alt={title} priority className="w-full h-full" />
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {product.images.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImage(img.image_url)}
                      className={`h-20 w-20 rounded-xl overflow-hidden border-2 shrink-0 ${
                        activeImage === img.image_url ? 'border-tejstitch-wine' : 'border-tejstitch-beige'
                      }`}
                    >
                      <SafeImage src={img.image_url} alt={img.alt_text || title} className="w-full h-full" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                <Badge variant="beige">{product.boutique_name}</Badge>
                {product.ready_to_wear && <Badge variant="success">{t.boutiquePage.readyToWear}</Badge>}
                {product.supports_custom_stitch && (
                  <Badge variant="rose">{t.boutiquePage.customStitchable}</Badge>
                )}
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">{title}</h1>

              <div className="flex items-center gap-3 text-sm text-stone-600">
                <span className="inline-flex items-center gap-1 font-bold text-tejstitch-charcoal">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {Number(product.rating_avg || 0).toFixed(1)} ({product.reviews_count})
                </span>
                <span>•</span>
                <span>{product.city}</span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold text-tejstitch-wine">₹{activePrice}</span>
                {product.compare_at_price_inr && (
                  <span className="text-lg text-stone-400 line-through">₹{product.compare_at_price_inr}</span>
                )}
              </div>

              <p className="text-base text-stone-700 leading-relaxed">{product.description}</p>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Card className="p-3.5 bg-white">
                  <span className="text-xs text-stone-500 block">Fabric</span>
                  <span className="font-semibold text-tejstitch-charcoal">{product.fabric || 'Handloom'}</span>
                </Card>
                <Card className="p-3.5 bg-white">
                  <span className="text-xs text-stone-500 block">Craft Style</span>
                  <span className="font-semibold text-tejstitch-charcoal">{product.craft_style || 'Artisan'}</span>
                </Card>
              </div>

              {/* Variants */}
              {product.variants.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-tejstitch-charcoal">
                    {locale === 'te' ? 'సైజు & రంగు ఎంచుకోండి' : 'Select Size & Color'}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((variant) => {
                      const active = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`min-h-[44px] px-4 py-2 rounded-xl border-2 text-sm font-semibold flex items-center gap-2 transition-colors ${
                            active
                              ? 'border-tejstitch-wine bg-tejstitch-wine text-white'
                              : 'border-tejstitch-beige bg-white text-tejstitch-charcoal hover:border-tejstitch-rose'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: variant.color_hex }}
                          />
                          <span>
                            {variant.size} • {variant.color_name}
                          </span>
                          <span className={`text-xs ${active ? 'text-tejstitch-rose' : 'text-stone-500'}`}>
                            ({variant.stock_quantity} left)
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    addToCart(product, selectedVariant, 1);
                    openDrawer();
                  }}
                >
                  <ShoppingBag className="w-5 h-5" />
                  {t.boutiquePage.addToBag}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => toggleWishlist(product.id, title)}
                >
                  <Heart
                    className={`w-5 h-5 ${isWishlisted(product.id) ? 'fill-tejstitch-wine text-tejstitch-wine' : ''}`}
                  />
                  {isWishlisted(product.id) ? t.boutiquePage.savedWishlist : t.boutiquePage.saveWishlist}
                </Button>
              </div>

              <Card className="p-4 bg-white border-tejstitch-rose/60 flex items-start gap-2.5 text-xs text-stone-700">
                <Info className="w-4 h-4 text-tejstitch-wine shrink-0 mt-0.5" />
                <span>
                  {locale === 'te'
                    ? 'మీరు బ్యాగ్ & విష్‌లిస్ట్‌లో సేవ్ చేయవచ్చు. ఆన్‌లైన్ చెకౌట్ మరియు Razorpay చెల్లింపులు దశ 4–5లో అందుబాటులోకి వస్తాయి.'
                    : 'Add to Bag and Wishlist are active locally. Backend checkout & Razorpay verification are scheduled for Phases 4–5.'}
                </span>
              </Card>
            </div>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
