'use client';

import React, { useState } from 'react';
import { 
  X, Heart, Sparkles, Scissors, ShoppingBag, Truck, RotateCcw, 
  ShieldCheck, Star, MapPin, Check, AlertCircle, Share2, Eye 
} from 'lucide-react';
import { store } from '@/lib/store';
import { aiEngine } from '@/lib/ai-engine';
import { Product, ProductVariant } from '@/lib/types';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onOpenMixMatchWithProduct: (product: Product) => void;
  onOpenCustomStitchWithProduct: (product: Product) => void;
  onOpenCart: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onOpenMixMatchWithProduct,
  onOpenCustomStitchWithProduct,
  onOpenCart
}) => {
  const [activeImageKey, setActiveImageKey] = useState<'front' | 'back' | 'side' | 'detail' | 'fabric' | 'model'>('front');
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product?.variants.find(v => v.quantity > 0) || product?.variants[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedSuccess, setAddedSuccess] = useState(false);

  if (!product || !selectedVariant) return null;

  const imagesList = Object.entries(product.images).filter(([_, url]) => Boolean(url));
  const isOutOfStock = selectedVariant.quantity <= 0;
  const isLowStock = selectedVariant.quantity > 0 && selectedVariant.quantity <= 3;

  const recommendations = aiEngine.recommendCompleteLook(product, store.getProducts());

  const handleAddToCart = (isBuyNow = false) => {
    setErrorMsg(null);
    try {
      store.addToCart({
        id: `cart_${Date.now()}`,
        productId: product.id,
        product,
        variantId: selectedVariant.id,
        size: selectedVariant.size,
        color: selectedVariant.color,
        quantity,
        price: product.price,
        isCustomStitch: false
      });

      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 2500);

      if (isBuyNow) {
        onClose();
        onOpenCart();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not add to cart');
    }
  };

  const handleShare = () => {
    const link = store.generateShareableWhatsAppLink(product);
    window.open(link, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border border-[#E6DEC9] relative max-h-[92vh] flex flex-col md:flex-row">
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 hover:bg-white text-stone-700 shadow transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* LEFT COLUMN: Gallery View */}
        <div className="w-full md:w-1/2 p-6 flex flex-col gap-4 bg-stone-100 border-r border-[#E6DEC9]">
          <div className="relative h-80 sm:h-96 rounded-2xl overflow-hidden shadow-sm bg-white">
            <img 
              src={product.images[activeImageKey] || product.images.front} 
              alt={product.name}
              className="w-full h-full object-cover"
            />

            <span className="absolute bottom-3 left-3 bg-[#1A1817]/80 text-white text-[10px] font-mono px-2.5 py-1 rounded backdrop-blur-md capitalize">
              View: {activeImageKey}
            </span>
          </div>

          {/* Thumbnail Gallery Row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {imagesList.map(([key, url]) => (
              <button
                key={key}
                onClick={() => setActiveImageKey(key as any)}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                  activeImageKey === key ? 'border-[#A93226] scale-105 shadow' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={url} alt={key} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Product Details & Microcopy */}
        <div className="w-full md:w-1/2 p-6 overflow-y-auto space-y-5">
          <div>
            <div className="flex justify-between items-center text-xs font-semibold text-[#A93226] mb-1">
              <span>{product.boutiqueName}</span>
              <div className="flex items-center text-amber-600 text-[11px]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 mr-1" />
                {product.rating} ({product.reviewsCount} reviews)
              </div>
            </div>

            <h2 className="font-editorial text-2xl font-bold text-stone-900 leading-snug">
              {product.name}
            </h2>

            <p className="text-xs text-stone-600 mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Pricing & Stock Status */}
          <div className="p-3.5 bg-white rounded-2xl border border-[#E6DEC9] flex items-center justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-stone-900">₹{product.price.toLocaleString()}</span>
                {product.originalPrice && (
                  <span className="text-xs text-stone-400 line-through">₹{product.originalPrice.toLocaleString()}</span>
                )}
              </div>
              <span className="text-[10px] text-stone-500 font-medium">Inclusive of all taxes</span>
            </div>

            <div>
              {isOutOfStock ? (
                <span className="bg-rose-100 text-rose-800 text-xs font-bold px-3 py-1 rounded-full border border-rose-200">
                  Out of Stock
                </span>
              ) : isLowStock ? (
                <span className="bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-full border border-amber-300 animate-pulse">
                  Only {selectedVariant.quantity} Left
                </span>
              ) : (
                <span className="bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1 rounded-full border border-emerald-300">
                  In Stock ({selectedVariant.quantity})
                </span>
              )}
            </div>
          </div>

          {/* Variant Selection (Sizes) */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold text-stone-800">
              <span>SELECT SIZE:</span>
              <span className="text-[11px] text-[#A93226] cursor-pointer hover:underline">View Size Guide</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => {
                const isSelected = selectedVariant.id === variant.id;
                const isVariantOut = variant.quantity <= 0;
                return (
                  <button
                    key={variant.id}
                    disabled={isVariantOut}
                    onClick={() => setSelectedVariant(variant)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all relative ${
                      isSelected 
                        ? 'bg-[#1A1817] text-[#FAF7F2] ring-2 ring-[#C5A880]' 
                        : isVariantOut 
                        ? 'bg-stone-200 text-stone-400 cursor-not-allowed line-through' 
                        : 'bg-white text-stone-800 border border-[#E6DEC9] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Added Success Banner */}
          {addedSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Added to your bag! Ready for checkout.</span>
            </div>
          )}

          {/* Section 31: Microcopy Actions */}
          <div className="space-y-2 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={isOutOfStock}
                onClick={() => handleAddToCart(false)}
                className={`py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  isOutOfStock 
                    ? 'bg-stone-300 text-stone-500 cursor-not-allowed' 
                    : 'bg-[#1A1817] hover:bg-stone-800 text-[#FAF7F2] shadow-md'
                }`}
              >
                <ShoppingBag className="w-4 h-4 text-amber-300" />
                ADD TO BAG
              </button>

              <button
                disabled={isOutOfStock}
                onClick={() => handleAddToCart(true)}
                className={`py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  isOutOfStock 
                    ? 'bg-stone-300 text-stone-500 cursor-not-allowed' 
                    : 'bg-[#A93226] hover:bg-[#8E281F] text-white shadow-md'
                }`}
              >
                MAKE IT MINE
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              {product.supportsMixMatch && (
                <button
                  onClick={() => { onClose(); onOpenMixMatchWithProduct(product); }}
                  className="py-2.5 rounded-2xl text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  TRY MIX & MATCH
                </button>
              )}

              {product.supportsCustomStitch && (
                <button
                  onClick={() => { onClose(); onOpenCustomStitchWithProduct(product); }}
                  className="py-2.5 rounded-2xl text-xs font-semibold bg-rose-50 text-rose-900 border border-rose-300 hover:bg-rose-100 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Scissors className="w-3.5 h-3.5 text-rose-700" />
                  CUSTOM STITCH
                </button>
              )}
            </div>

            <button
              onClick={handleShare}
              className="w-full py-2 rounded-xl text-xs font-medium text-stone-600 hover:text-stone-900 border border-stone-200 hover:bg-stone-100 transition-colors flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-600" />
              Share on WhatsApp
            </button>
          </div>

          {/* Delivery & Return Info */}
          <div className="p-4 bg-white rounded-2xl border border-[#E6DEC9] space-y-2.5 text-xs text-stone-700">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-700" />
              <span>Standard Delivery: <strong>2-4 Days (Express Doorstep)</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-700" />
              <span>Fit Guarantee: <strong>Free pickup & alteration if needed</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
