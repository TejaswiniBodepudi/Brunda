'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Heart,
  Info,
  MapPin,
  Scissors,
  ShoppingBag,
  Star,
  Store,
  Truck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BoutiqueItem,
  fetchBoutiqueDetail,
  fetchProductDetail,
  fetchProducts,
  ProductItem,
  ProductVariantItem,
} from '@/lib/api/catalog';
import { translateRegionalTradition, useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { ProductQuickViewModal } from '@/components/marketplace/ProductQuickViewModal';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const pd = t.marketplaceDiscovery.productDetail;
  const { addToCart, toggleWishlist, isWishlisted, openDrawer } = useCart();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [boutique, setBoutique] = useState<BoutiqueItem | null>(null);
  const [related, setRelated] = useState<ProductItem[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantItem | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let found: ProductItem | null = null;
      try {
        found = await fetchProductDetail(params.id);
      } catch {
        const list = await fetchProducts();
        found = list.find((p) => p.id === params.id || p.slug === params.id) || null;
      }
      setProduct(found);
      if (found) {
        setSelectedVariant(found.variants.find((v) => v.stock_quantity > 0) || found.variants[0] || null);
        const primary = found.images.find((i) => i.is_primary)?.image_url || found.images[0]?.image_url || '';
        setActiveImage(primary);

        const [bDetail, relList] = await Promise.all([
          fetchBoutiqueDetail(found.boutique).catch(() => null),
          fetchProducts({ category: found.category }).catch(() => []),
        ]);
        setBoutique(bDetail);
        setRelated(relList.filter((item) => item.id !== found!.id).slice(0, 4));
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
  const variantInStock = selectedVariant
    ? selectedVariant.stock_quantity > 0
    : (product?.variants || []).length === 0 || (product?.variants || []).some((v) => v.stock_quantity > 0);

  const handleZoomMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link
            href="/boutique"
            className="inline-flex items-center gap-1.5 font-semibold text-tejstitch-wine hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.nav.boutique}
          </Link>
          {product?.category_name && (
            <Link
              href={`/boutique?category=${encodeURIComponent(product.category)}`}
              className="text-xs font-semibold text-stone-600 hover:text-tejstitch-wine"
            >
              {locale === 'te' && product.category_name_te ? product.category_name_te : product.category_name}
            </Link>
          )}
        </div>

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
          <EmptyStateCard title={t.boutiquePage.emptyTitle} body={t.boutiquePage.emptyBody} />
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Interactive Gallery & Zoom */}
              <div className="lg:col-span-6 space-y-3">
                <div
                  onMouseMove={handleZoomMouseMove}
                  onClick={() => setIsZoomed((z) => !z)}
                  role="button"
                  tabIndex={0}
                  aria-label={isZoomed ? 'Reset image zoom' : 'Zoom in on product photograph'}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsZoomed((z) => !z);
                    }
                  }}
                  className="relative h-[430px] sm:h-[500px] rounded-3xl overflow-hidden border border-tejstitch-beige bg-white cursor-zoom-in select-none"
                >
                  <div
                    className="w-full h-full transition-transform duration-200"
                    style={{
                      transform: isZoomed ? 'scale(1.85)' : 'scale(1)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }}
                  >
                    <SafeImage src={activeImage} alt={title} priority className="w-full h-full object-top" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsZoomed((z) => !z);
                    }}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-tejstitch-beige px-3 py-1.5 text-xs font-bold text-tejstitch-wine shadow-sm"
                  >
                    {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                    <span>{isZoomed ? (locale === 'te' ? 'సాధారణం' : 'Reset Zoom') : locale === 'te' ? 'జూమ్ చూడండి' : 'Zoom Texture'}</span>
                  </button>
                </div>

                {product.images.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {product.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => {
                          setActiveImage(img.image_url);
                          setIsZoomed(false);
                        }}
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

              {/* Details & Commerce Actions */}
              <div className="lg:col-span-6 space-y-5">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="beige">{product.boutique_name}</Badge>
                  {product.is_handloom_verified ? (
                    <Badge variant="deepgreen">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {locale === 'te' ? 'హ్యాండ్లూమ్ ధృవీకరించబడింది' : 'Verified Handloom'}
                    </Badge>
                  ) : product.regional_tradition ? (
                    <Badge variant="gold">{translateRegionalTradition(product.regional_tradition, locale)}</Badge>
                  ) : null}
                  {product.occasion && <Badge variant="terracotta">{product.occasion}</Badge>}
                  {product.ready_to_wear && <Badge variant="success">{t.boutiquePage.readyToWear}</Badge>}
                  {product.supports_custom_stitch && (
                    <Badge variant="rose">{t.boutiquePage.customStitchable}</Badge>
                  )}
                </div>

                <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">{title}</h1>

                <div className="flex flex-wrap items-center gap-3 text-sm text-stone-600">
                  <span className="inline-flex items-center gap-1 font-bold text-tejstitch-charcoal">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    {Number(product.rating_avg || 0).toFixed(1)} ({product.reviews_count})
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-tejstitch-terracotta" />
                    {product.city}
                  </span>
                  {selectedVariant && (
                    <>
                      <span>•</span>
                      <span className={selectedVariant.stock_quantity > 0 ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {selectedVariant.stock_quantity > 0
                          ? `${selectedVariant.stock_quantity} ${locale === 'te' ? 'స్టాక్‌లో ఉన్నాయి' : 'in stock'}`
                          : locale === 'te'
                          ? 'స్టాక్ అయిపోయింది'
                          : 'Out of stock'}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-tejstitch-wine">₹{activePrice}</span>
                  {product.compare_at_price_inr && (
                    <span className="text-lg text-stone-400 line-through">₹{product.compare_at_price_inr}</span>
                  )}
                </div>

                <p className="text-base text-stone-700 leading-relaxed">{product.description}</p>

                {/* Fabric, Craft & Origin Details */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                  <Card className="p-3.5 bg-white">
                    <span className="text-xs text-stone-500 block">
                      {locale === 'te' ? 'ఫ్యాబ్రిక్' : 'Fabric'}
                    </span>
                    <span className="font-semibold text-tejstitch-charcoal">
                      {product.fabric || (locale === 'te' ? 'విక్రేత పేర్కొన్నది' : 'Seller listed')}
                    </span>
                  </Card>
                  <Card className="p-3.5 bg-white">
                    <span className="text-xs text-stone-500 block">
                      {locale === 'te' ? 'క్రాఫ్ట్ శైలి' : 'Craft / Weave'}
                    </span>
                    <span className="font-semibold text-tejstitch-charcoal">
                      {product.craft_style || (locale === 'te' ? 'సంప్రదాయ వర్క్' : 'Boutique Finish')}
                    </span>
                  </Card>
                  <Card className="p-3.5 bg-white col-span-2 sm:col-span-1">
                    <span className="text-xs text-stone-500 block">
                      {locale === 'te' ? 'సందర్భం' : 'Occasion'}
                    </span>
                    <span className="font-semibold text-tejstitch-charcoal">
                      {product.occasion || (locale === 'te' ? 'రోజువారీ & పండుగ' : 'Festive & Ethnic')}
                    </span>
                  </Card>
                </div>

                {/* Variants */}
                {product.variants.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-sm font-bold text-tejstitch-charcoal">
                      {locale === 'te' ? 'సైజు & రంగు ఎంచుకోండి' : 'Select Size & Colour'}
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
                                : 'border-tejstitch-beige bg-white text-tejstitch-charcoal hover:border-tejstitch-gold'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: variant.color_hex }}
                            />
                            <span>
                              {variant.size} • {variant.color_name}
                            </span>
                            <span className={`text-xs ${active ? 'text-tejstitch-goldLight' : 'text-stone-500'}`}>
                              ({variant.stock_quantity} {pd.unitsLeft})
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
                    disabled={!variantInStock}
                    onClick={() => {
                      addToCart(product, selectedVariant, 1);
                      openDrawer();
                    }}
                  >
                    <ShoppingBag className="w-5 h-5" />
                    {variantInStock
                      ? t.boutiquePage.addToBag
                      : locale === 'te'
                      ? 'స్టాక్ లేదు'
                      : 'Out of Stock'}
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

                {(product.category_slug === 'sarees' || product.category_slug === 'half-sarees') ? (
                  <Card className="p-4 sm:p-5 bg-[#FAF5EC] border-tejstitch-gold/50 space-y-3">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-tejstitch-wine flex items-center gap-1.5">
                        <Scissors className="w-4 h-4 shrink-0" />
                        {pd.matchingBlouseTitle}
                      </p>
                      <p className="text-xs text-stone-700 leading-relaxed">{pd.matchingBlouseBody}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/studios?tab=blouse&fabric=${encodeURIComponent(product.fabric || product.name)}`}
                      >
                        <Button variant="primary" size="sm">
                          <Scissors className="w-4 h-4" />
                          {pd.exploreBlouseStudio}
                        </Button>
                      </Link>
                      <Link href="/tailors?service=alterations">
                        <Button variant="outline" size="sm">
                          {pd.sareeFallPicoBtn}
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ) : (
                  product.supports_custom_stitch && (
                    <Link
                      href={`/studios?tab=${
                        product.category_slug === 'saree-blouse' ? 'blouse' : 'outfit'
                      }&fabric=${encodeURIComponent(product.fabric || product.name)}`}
                      className="block"
                    >
                      <Button
                        variant="secondary"
                        className="w-full justify-center bg-[#FAF5EC] border-tejstitch-gold/50 text-tejstitch-wine"
                      >
                        <Scissors className="w-4 h-4" />
                        {pd.customizeGarmentBtn}
                      </Button>
                    </Link>
                  )
                )}

                {/* Real Seller & Local Delivery Information */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Card className="p-4 bg-[#FAF5EC] border-tejstitch-gold/40 space-y-1.5 text-xs text-stone-700">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-tejstitch-wine flex items-center gap-1.5">
                        <Store className="w-4 h-4" />
                        {pd.sellerProfileTitle}
                      </p>
                      {(boutique?.verification_status === 'verified' || product.boutique_verified) && (
                        <Badge variant="deepgreen">{pd.verifiedSellerBadge}</Badge>
                      )}
                    </div>
                    <p className="font-semibold text-tejstitch-charcoal">
                      {locale === 'te' && boutique?.business_name_te
                        ? boutique.business_name_te
                        : boutique?.business_name || product.boutique_name}
                    </p>
                    <p>
                      {boutique?.address_line ? `${boutique.address_line}, ` : ''}
                      {boutique?.city || product.city}
                      {boutique?.state ? `, ${boutique.state}` : ''}
                    </p>
                    {boutique?.opening_hours && (
                      <p className="inline-flex items-center gap-1 text-stone-500">
                        <Clock className="w-3 h-3" /> {boutique.opening_hours}
                      </p>
                    )}
                    <div className="pt-1 flex flex-wrap gap-3">
                      <Link
                        href={`/boutique?boutique=${encodeURIComponent(product.boutique)}`}
                        className="font-bold text-tejstitch-burgundy underline"
                      >
                        {pd.visitStoreBtn}
                      </Link>
                      <Link href="/boutiques" className="font-semibold text-stone-600 underline">
                        {locale === 'te' ? 'అన్ని బొటిక్‌లు' : 'All Boutiques'}
                      </Link>
                    </div>
                  </Card>

                  <Card className="p-4 bg-white border-tejstitch-beige space-y-1.5 text-xs text-stone-700">
                    <p className="font-bold text-tejstitch-wine flex items-center gap-1.5">
                      <Truck className="w-4 h-4" />
                      {pd.deliveryTitle}
                    </p>
                    <p>{pd.freeDeliveryNote}</p>
                    <p className="text-stone-600">
                      {pd.localCityDelivery} <strong>{boutique?.city || product.city}</strong> • {pd.dispatchTimeline}
                    </p>
                    <p className="inline-flex items-start gap-1 text-stone-600">
                      <Info className="w-3.5 h-3.5 text-tejstitch-gold shrink-0 mt-0.5" />
                      <span>
                        {product.is_handloom_verified
                          ? locale === 'te'
                            ? 'హ్యాండ్లూమ్ మూలం ధృవీకరించబడింది.'
                            : 'Handloom origin verified by TEJSTITCH.'
                          : locale === 'te'
                          ? 'ఫ్యాబ్రిక్ వివరాలు విక్రేత అందించిన సమాచారం ఆధారంగా ఉన్నాయి.'
                          : 'Fabric & regional details are seller-provided.'}
                      </span>
                    </p>
                  </Card>
                </div>
              </div>
            </div>

            {/* Real Related Products from the Same Category */}
            {related.length > 0 && (
              <section className="pt-6 border-t border-tejstitch-beige space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                      {locale === 'te' ? 'సంబంధిత బొటిక్ వస్త్రాలు' : 'Related Products in This Category'}
                    </h2>
                    <p className="text-xs text-stone-600">
                      {locale === 'te'
                        ? 'ధృవీకరించబడిన స్థానిక బొటిక్‌ల నుండి మరిన్ని ఎంపికలు.'
                        : 'Live boutique items from the same Indian fashion category.'}
                    </p>
                  </div>
                  <Link href={`/boutique?category=${encodeURIComponent(product.category)}`} className="text-xs font-bold text-tejstitch-wine underline">
                    {locale === 'te' ? 'అన్నీ చూడండి' : 'Explore More'}
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} onQuickView={setQuickViewProduct} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <ProductQuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </PublicShell>
  );
}
