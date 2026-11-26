'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { ProductItem } from '@/lib/api/catalog';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';

export function ProductCard({ product }: { product: ProductItem }) {
  const { t, locale } = useI18n();
  const { addToCart, toggleWishlist, isWishlisted } = useCart();

  const title = locale === 'te' && product.name_te ? product.name_te : product.name;
  const primaryImage =
    product.images.find((img) => img.is_primary)?.image_url || product.images[0]?.image_url;
  const wishlisted = isWishlisted(product.id);
  const firstVariant = product.variants[0] || null;

  return (
    <Card className="overflow-hidden flex flex-col justify-between hover:shadow-fashion-lg transition-shadow">
      <div>
        <div className="relative h-60 bg-tejstitch-beige overflow-hidden group">
          <Link href={`/boutique/${product.id}`} className="block w-full h-full">
            <SafeImage
              src={primaryImage}
              alt={title}
              priority
              className="w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
          </Link>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id, title)}
            aria-label={wishlisted ? t.boutiquePage.savedWishlist : t.boutiquePage.saveWishlist}
            className="absolute top-3 right-3 h-10 w-10 rounded-full bg-white/95 text-tejstitch-wine flex items-center justify-center shadow-sm hover:bg-white transition-colors"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-tejstitch-wine text-tejstitch-wine' : ''}`} />
          </button>

          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            {product.ready_to_wear && <Badge variant="beige">{t.boutiquePage.readyToWear}</Badge>}
            {product.supports_custom_stitch && (
              <Badge variant="rose">{t.boutiquePage.customStitchable}</Badge>
            )}
          </div>
        </div>

        <div className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-semibold text-tejstitch-burgundy truncate">{product.boutique_name}</span>
            <span className="inline-flex items-center gap-1 font-bold text-tejstitch-charcoal shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {Number(product.rating_avg || 0).toFixed(1)}
            </span>
          </div>

          <Link href={`/boutique/${product.id}`}>
            <h3 className="font-editorial text-lg font-bold text-tejstitch-charcoal hover:text-tejstitch-wine transition-colors line-clamp-2">
              {title}
            </h3>
          </Link>

          <p className="text-xs text-stone-600">
            {product.fabric} {product.craft_style ? `• ${product.craft_style}` : ''}
          </p>

          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-xl font-bold text-tejstitch-wine">₹{product.price_inr}</span>
            {product.compare_at_price_inr && (
              <span className="text-sm text-stone-400 line-through">₹{product.compare_at_price_inr}</span>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 flex gap-2">
        <Button
          variant="primary"
          className="flex-1 text-xs sm:text-sm whitespace-nowrap px-3"
          onClick={() => addToCart(product, firstVariant, 1)}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span>{t.boutiquePage.addToBag}</span>
        </Button>
        <Link href={`/boutique/${product.id}`} className="shrink-0">
          <Button variant="outline" className="text-xs sm:text-sm px-3 whitespace-nowrap">
            {locale === 'te' ? 'వివరాలు' : 'Details'}
          </Button>
        </Link>
      </div>
    </Card>
  );
}
