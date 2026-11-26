'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Filter,
  Palette,
  Scissors,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { fetchProducts, ProductItem } from '@/lib/api/catalog';
import { useCart } from '@/lib/cart/CartContext';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

export interface RegionalTextileSpec {
  id: string;
  regionKey: string;
  titleEn: string;
  titleTe: string;
  originEn: string;
  originTe: string;
  noteEn: string;
  noteTe: string;
  image: string;
}

export const AP_REGIONAL_WEAVES: RegionalTextileSpec[] = [
  {
    id: 'mangalagiri',
    regionKey: 'Mangalagiri',
    titleEn: 'Mangalagiri',
    titleTe: 'మంగళగిరి',
    originEn: 'Guntur District, AP',
    originTe: 'గుంటూరు జిల్లా, ఆంధ్రప్రదేశ్',
    noteEn: 'Crisp cotton & silk-cotton known for signature Nizam temple zari borders.',
    noteTe: 'నిజాం టెంపుల్ జరీ అంచుతో కూడిన మన్నికైన కాటన్ & పట్టు-కాటన్.',
    image: '/images/indian/fabric-mangalagiri.jpg',
  },
  {
    id: 'uppada',
    regionKey: 'Uppada',
    titleEn: 'Uppada Jamdani',
    titleTe: 'ఉప్పాడ జాందానీ',
    originEn: 'Kakinada Coast, AP',
    originTe: 'కాకినాడ తీరం, ఆంధ్రప్రదేశ్',
    noteEn: 'Feather-light pure silk woven with fine zari butis for graceful drape.',
    noteTe: 'సున్నితమైన జరీ బూటీలతో తేలికపాటి స్వచ్ఛమైన పట్టు నేత.',
    image: '/images/indian/fabric-uppada.jpg',
  },
  {
    id: 'gadwal',
    regionKey: 'Gadwal',
    titleEn: 'Gadwal Kuttu',
    titleTe: 'గద్వాల్ కుట్టు',
    originEn: 'Telugu Heritage Border',
    originTe: 'తెలుగు సంప్రదాయ జరీ నేత',
    noteEn: 'Interlocked silk-cotton body paired with rich contrasting temple pallus.',
    noteTe: 'కాటన్ బాడీకి రిచ్ సిల్క్ & జరీ పల్లు కలయికతో ప్రత్యేకమైన నేత.',
    image: '/images/indian/fabric-gadwal.jpg',
  },
  {
    id: 'venkatagiri',
    regionKey: 'Venkatagiri',
    titleEn: 'Venkatagiri',
    titleTe: 'వెంకటగిరి',
    originEn: 'Tirupati & Nellore Belt, AP',
    originTe: 'నెల్లూరు-తిరుపతి ప్రాంతం, AP',
    noteEn: 'Airy fine-count cotton & jamdani zari suitable for warm Andhra summers.',
    noteTe: 'వేసవికి హాయిగా ఉండే సున్నితమైన కాటన్ & జరీ అంచు.',
    image: '/images/indian/fabric-venkatagiri.jpg',
  },
  {
    id: 'kalamkari',
    regionKey: 'Kalamkari',
    titleEn: 'Kalamkari Prints',
    titleTe: 'కలంకారీ ప్రింట్లు',
    originEn: 'Srikalahasti & Machilipatnam, AP',
    originTe: 'శ్రీకాళహస్తి & మచిలీపట్నం, AP',
    noteEn: 'Botanical paisley & lotus motifs ideal for ethnic kurtis and saree blouses.',
    noteTe: 'తామర & ప్రకృతి చిత్రాలతో సహజమైన రంగుల ప్రింట్.',
    image: '/images/indian/fabric-kalamkari.jpg',
  },
];

const FABRIC_GROUPS = [
  { id: 'all', en: 'All Fabrics', te: 'అన్నీ' },
  { id: 'cotton', en: 'Cotton & Prints', te: 'కాటన్ & ప్రింట్లు' },
  { id: 'silk', en: 'Pure Silk & Brocade', te: 'పట్టు & బ్రొకేడ్' },
  { id: 'silk-cotton', en: 'Silk Cotton', te: 'పట్టు కాటన్' },
  { id: 'chanderi', en: 'Chanderi & Organza', te: 'చందేరి & ఆర్గాంజా' },
];

export function FabricExplorer({ initialRegion = '' }: { initialRegion?: string }) {
  const { locale } = useI18n();
  const { addToCart } = useCart();

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fabricGroup, setFabricGroup] = useState('all');
  const [regionFilter, setRegionFilter] = useState(initialRegion);
  const [selectedColorHex, setSelectedColorHex] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchProducts();
      setProducts(list);
    } catch {
      setError(
        locale === 'te'
          ? 'ఫ్యాబ్రిక్ జాబితా లోడ్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.'
          : 'Could not load boutique fabrics right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Extract genuine colour swatches directly from seller-configured ProductVariants
  const liveSwatches = useMemo(() => {
    const map = new Map<string, { color_hex: string; color_name: string }>();
    for (const prod of products) {
      for (const v of prod.variants || []) {
        if (v.color_hex && !map.has(v.color_hex.toLowerCase())) {
          map.set(v.color_hex.toLowerCase(), { color_hex: v.color_hex, color_name: v.color_name });
        }
      }
    }
    return Array.from(map.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const fabricHaystack = `${p.fabric} ${p.craft_style} ${p.regional_tradition || ''} ${p.name}`.toLowerCase();
      if (regionFilter && !fabricHaystack.includes(regionFilter.toLowerCase())) {
        return false;
      }
      if (fabricGroup === 'cotton' && !fabricHaystack.includes('cotton') && !fabricHaystack.includes('kalamkari')) {
        return false;
      }
      if (fabricGroup === 'silk' && !fabricHaystack.includes('silk') && !fabricHaystack.includes('brocade')) {
        return false;
      }
      if (fabricGroup === 'silk-cotton' && !fabricHaystack.includes('silk cotton') && !fabricHaystack.includes('silk-cotton')) {
        return false;
      }
      if (fabricGroup === 'chanderi' && !fabricHaystack.includes('chanderi') && !fabricHaystack.includes('organza')) {
        return false;
      }
      if (
        selectedColorHex &&
        !(p.variants || []).some((v) => v.color_hex.toLowerCase() === selectedColorHex.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [products, regionFilter, fabricGroup, selectedColorHex]);

  return (
    <div className="space-y-8">
      {/* Texture & Weave Swatch Showcase */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
              {locale === 'te' ? 'ఆంధ్ర & భారతీయ వస్త్ర సంప్రదాయాలు' : 'Regional Textile & Texture Guide'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              {locale === 'te'
                ? 'లైవ్ బొటిక్ ఫ్యాబ్రిక్‌లను ఫిల్టర్ చేయడానికి ఒక నేతపై క్లిక్ చేయండి.'
                : 'Select a weave texture below to filter live seller-listed fabrics and blouse pieces.'}
            </p>
          </div>
          {regionFilter && (
            <button
              type="button"
              onClick={() => setRegionFilter('')}
              className="text-xs font-bold text-tejstitch-wine underline min-h-[36px]"
            >
              {locale === 'te' ? 'అన్ని ప్రాంతాలు చూపించు' : 'Show All Traditions'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {AP_REGIONAL_WEAVES.map((weave) => {
            const active = regionFilter.toLowerCase() === weave.regionKey.toLowerCase();
            return (
              <button
                key={weave.id}
                type="button"
                onClick={() => setRegionFilter(active ? '' : weave.regionKey)}
                className={`text-left rounded-2xl overflow-hidden border transition-all bg-white group ${
                  active
                    ? 'border-tejstitch-wine ring-2 ring-tejstitch-gold/70 shadow-fashion-lg'
                    : 'border-tejstitch-beige hover:border-tejstitch-gold shadow-sm'
                }`}
              >
                <div className="h-32 overflow-hidden bg-tejstitch-beige">
                  <SafeImage
                    src={weave.image}
                    alt={locale === 'te' ? weave.titleTe : weave.titleEn}
                    className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-tejstitch-terracotta">
                    {locale === 'te' ? weave.originTe : weave.originEn}
                  </p>
                  <h3 className="font-editorial text-base font-bold text-tejstitch-wine">
                    {locale === 'te' ? weave.titleTe : weave.titleEn}
                  </h3>
                  <p className="text-xs text-stone-600 line-clamp-2">
                    {locale === 'te' ? weave.noteTe : weave.noteEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters: Fabric Type & Live Swatch Colours */}
      <Card className="p-4 sm:p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              {locale === 'te' ? 'ఫ్యాబ్రిక్ రకం:' : 'Fabric Type:'}
            </span>
            {FABRIC_GROUPS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setFabricGroup(grp.id)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  fabricGroup === grp.id
                    ? 'bg-tejstitch-wine text-white border-tejstitch-wine'
                    : 'bg-tejstitch-cream text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-gold'
                }`}
              >
                {locale === 'te' ? grp.te : grp.en}
              </button>
            ))}
          </div>

          {liveSwatches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-500">
                <Palette className="w-3.5 h-3.5" />
                {locale === 'te' ? 'రంగు:' : 'Seller Swatches:'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedColorHex('')}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  !selectedColorHex ? 'bg-tejstitch-charcoal text-white border-tejstitch-charcoal' : 'border-tejstitch-beige text-stone-600'
                }`}
              >
                {locale === 'te' ? 'అన్నీ' : 'All'}
              </button>
              {liveSwatches.map((sw) => (
                <button
                  key={sw.color_hex}
                  type="button"
                  onClick={() =>
                    setSelectedColorHex(selectedColorHex === sw.color_hex ? '' : sw.color_hex)
                  }
                  title={sw.color_name}
                  aria-label={`Filter color ${sw.color_name}`}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    selectedColorHex === sw.color_hex
                      ? 'border-tejstitch-wine scale-110 ring-2 ring-tejstitch-gold'
                      : 'border-white shadow'
                  }`}
                  style={{ backgroundColor: sw.color_hex }}
                />
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Real Inventory Listings */}
      {loading ? (
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard
          title={locale === 'te' ? 'ఫ్యాబ్రిక్స్ లోడ్ కాలేదు' : 'Could not load fabrics'}
          message={error}
          onRetry={loadProducts}
          retryLabel={locale === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyStateCard
          title={
            locale === 'te'
              ? 'ఈ వస్త్ర రకంలో ప్రస్తుతం విక్రేత ఉత్పత్తులు లేవు'
              : 'No seller listings match this weave filter yet'
          }
          body={
            locale === 'te'
              ? 'ధృవీకరించబడిన స్థానిక బొటిక్‌లు కొత్త వస్త్రాలను జోడించినప్పుడు అవి ఇక్కడ కనిపిస్తాయి. ప్రస్తుతానికి ఇతర నేతలను చూడండి.'
              : 'We only display genuine products uploaded by verified boutiques. Clear the filter to browse all available fabrics.'
          }
          actionLabel={locale === 'te' ? 'అన్ని ఫ్యాబ్రిక్స్ చూడండి' : 'Reset Fabric Filters'}
          onAction={() => {
            setRegionFilter('');
            setFabricGroup('all');
            setSelectedColorHex('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const title = locale === 'te' && product.name_te ? product.name_te : product.name;
            const firstImg = product.images.find((i) => i.is_primary)?.image_url || product.images[0]?.image_url;
            const totalStock = (product.variants || []).reduce((acc, v) => acc + (v.stock_quantity || 0), 0);
            const firstAvailableVariant = (product.variants || []).find((v) => v.stock_quantity > 0) || product.variants[0] || null;

            return (
              <Card key={product.id} className="overflow-hidden bg-white flex flex-col justify-between">
                <div>
                  <div className="h-56 bg-tejstitch-beige relative overflow-hidden">
                    <SafeImage src={firstImg} alt={title} className="w-full h-full" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {product.is_handloom_verified ? (
                        <Badge variant="deepgreen">
                          <CheckCircle2 className="w-3 h-3" />
                          {locale === 'te' ? 'హ్యాండ్లూమ్ ధృవీకరించబడింది' : 'Verified Handloom'}
                        </Badge>
                      ) : product.regional_tradition ? (
                        <Badge variant="gold">{product.regional_tradition}</Badge>
                      ) : null}
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <Badge variant={totalStock > 0 ? 'beige' : 'neutral'}>
                        {totalStock > 0
                          ? locale === 'te'
                            ? `${totalStock} స్టాక్‌లో ఉన్నాయి`
                            : `${totalStock} in stock`
                          : locale === 'te'
                          ? 'స్టాక్ లేదు'
                          : 'Out of stock'}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <p className="text-xs font-semibold text-tejstitch-terracotta truncate">
                      {product.boutique_name} • {product.city}
                    </p>
                    <Link href={`/boutique/${product.id}`}>
                      <h3 className="font-editorial text-lg font-bold text-tejstitch-charcoal hover:text-tejstitch-wine">
                        {title}
                      </h3>
                    </Link>
                    <p className="text-xs text-stone-600">
                      {product.fabric || 'Boutique Textile'} {product.craft_style ? `• ${product.craft_style}` : ''}
                    </p>

                    {/* Variant Swatches */}
                    {(product.variants || []).length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {product.variants.map((v) => (
                          <span
                            key={v.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tejstitch-ivory border border-tejstitch-beige text-[11px] text-stone-700"
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-stone-300"
                              style={{ backgroundColor: v.color_hex }}
                            />
                            {v.color_name} ({v.size})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-xl font-bold text-tejstitch-wine">₹{product.price_inr}</span>
                      {product.compare_at_price_inr && (
                        <span className="text-xs text-stone-400 line-through">₹{product.compare_at_price_inr}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1 whitespace-nowrap"
                    disabled={totalStock <= 0}
                    onClick={() => addToCart(product, firstAvailableVariant, 1)}
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    {locale === 'te' ? 'బ్యాగ్‌లో వేయండి' : 'Add to Bag'}
                  </Button>
                  {product.supports_custom_stitch && (
                    <Link
                      href={`/studios?tab=blouse&fabric=${encodeURIComponent(product.fabric || product.name)}`}
                      className="flex-1"
                    >
                      <Button variant="outline" size="sm" className="w-full whitespace-nowrap">
                        <Scissors className="w-4 h-4 shrink-0" />
                        {locale === 'te' ? 'కుట్టించండి' : 'Stitch with This'}
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Bridge CTA to Design Studios */}
      <Card className="p-5 sm:p-6 bg-tejstitch-wine text-white border-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-tejstitch-goldLight font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {locale === 'te' ? 'ఇప్పటికే చీర లేదా వస్త్రం ఉందా?' : 'Already have your own Saree or Unstitched Fabric?'}
          </p>
          <p className="font-editorial text-xl font-bold">
            {locale === 'te'
              ? 'మీ స్వంత వస్త్రాన్ని కస్టమ్ బ్లౌజ్ లేదా డ్రెస్‌గా కుట్టించండి'
              : 'Send your custom stitching design directly to a verified Guntur tailor.'}
          </p>
        </div>
        <Link href="/studios?tab=blouse">
          <Button variant="secondary" className="whitespace-nowrap bg-[#FAF5EC] text-tejstitch-wine hover:bg-white">
            <Scissors className="w-4 h-4" />
            {locale === 'te' ? 'బ్లౌజ్ డిజైన్ స్టూడియో' : 'Open Blouse Studio'}
          </Button>
        </Link>
      </Card>
    </div>
  );
}
