'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Scissors, ShoppingBag, Shield, Trash2, RefreshCw, 
  Check, Info, Lock, Share2, Upload, AlertTriangle, Layers, Eye, User,
  Compass
} from 'lucide-react';
import { store } from '@/lib/store';
import { aiEngine } from '@/lib/ai-engine';
import { Product, SavedOutfit } from '@/lib/types';
import { validateUploadImageFile } from '@/lib/studio/validation';

interface MixAndMatchCanvasProps {
  initialTopProduct?: Product;
  onOpenCart: () => void;
}

export const MixAndMatchCanvas: React.FC<MixAndMatchCanvasProps> = ({ 
  initialTopProduct,
  onOpenCart 
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  
  // Section 13: Mode Options ('explore' vs 'my_look')
  const [modeOption, setModeOption] = useState<'explore' | 'my_look'>('explore');

  // Mix & Match Selections
  const [selectedTop, setSelectedTop] = useState<Product | undefined>(initialTopProduct);
  const [selectedBottom, setSelectedBottom] = useState<Product | undefined>();
  const [selectedFootwear, setSelectedFootwear] = useState<Product | undefined>();
  const [selectedOccasion, setSelectedOccasion] = useState('Festive');
  const [colorPreference, setColorPreference] = useState('Jewel tones');
  const [accessoryPreference, setAccessoryPreference] = useState('Temple jewellery');
  const [footwearPreference, setFootwearPreference] = useState('Kolhapuri mojris');

  // Avatar / Photo state
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);

  // Fashion-Tech Generation Animation States
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<string>('Preparing your look...');
  const [previewResult, setPreviewResult] = useState<{
    previewImageUrl: string;
    isVisualApproximation: boolean;
    disclaimer: string;
  } | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const prods = store.getProducts();
    setProducts(prods);

    if (!initialTopProduct) {
      const top = prods.find(p => p.category === 'Blouse' || p.category === 'Kurti');
      if (top) setSelectedTop(top);
    }

    const bottom = prods.find(p => p.category === 'Skirt' || p.category === 'Pants');
    if (bottom) setSelectedBottom(bottom);
  }, [initialTopProduct]);

  const matchesOccasion = (product: Product) =>
    selectedOccasion === 'Any occasion' || product.occasions.includes(selectedOccasion);
  const tops = products.filter(p =>
    p.supportsMixMatch && (p.category === 'Blouse' || p.category === 'Kurti') && matchesOccasion(p)
  );
  const bottoms = products.filter(p =>
    p.supportsMixMatch && (p.category === 'Skirt' || p.category === 'Pants') && matchesOccasion(p)
  );

  useEffect(() => {
    if (!tops.some(product => product.id === selectedTop?.id)) setSelectedTop(tops[0]);
    if (!bottoms.some(product => product.id === selectedBottom?.id)) setSelectedBottom(bottoms[0]);
  }, [selectedOccasion, products, selectedTop?.id, selectedBottom?.id]);

  const handleGeneratePreview = async () => {
    setIsGenerating(true);

    const steps = [
      'Reading your selected catalog pieces...',
      'Comparing occasion and colour preferences...',
      'Preparing a demo style pairing...',
      'Choosing a catalog reference image...'
    ];

    for (const step of steps) {
      setGenerationStep(step);
      await new Promise(r => setTimeout(r, 350));
    }

    try {
      const res = await aiEngine.generateOutfitPreview({
        topProduct: selectedTop,
        bottomProduct: selectedBottom,
        footwearProduct: selectedFootwear,
        occasion: selectedOccasion,
        colorPreference,
        accessoryPreference,
        footwearPreference,
        userPhotoUrl: modeOption === 'my_look' ? (uploadedPhotoUrl || undefined) : undefined,
        userAvatarType: 'model_female_1'
      });
      setPreviewResult(res);
    } catch (e) {
      console.error(e);
      setToastMsg('Unable to create a style preview right now. Please try again.');
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveLook = () => {
    if (!previewResult) return;
    const total = (selectedTop?.price || 0) + (selectedBottom?.price || 0);
    store.saveOutfit({
      userId: store.getCurrentUser().id,
      title: `${selectedTop?.name || 'Top'} + ${selectedBottom?.name || 'Bottom'} Look`,
      topProduct: selectedTop,
      bottomProduct: selectedBottom,
      footwearProduct: selectedFootwear,
      occasion: selectedOccasion,
      colorPreference,
      accessoryPreference,
      footwearPreference,
      previewImageUrl: previewResult.previewImageUrl,
      totalPrice: total
    });

    setToastMsg('Saved outfit to "My Looks"!');
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleBuyCompleteLook = () => {
    if (selectedTop) {
      store.addToCart({
        id: `cart_${Date.now()}_top`,
        productId: selectedTop.id,
        product: selectedTop,
        variantId: selectedTop.variants[0].id,
        size: selectedTop.variants[0].size,
        color: selectedTop.colors[0],
        quantity: 1,
        price: selectedTop.price,
        isCustomStitch: false
      });
    }

    if (selectedBottom) {
      store.addToCart({
        id: `cart_${Date.now()}_bottom`,
        productId: selectedBottom.id,
        product: selectedBottom,
        variantId: selectedBottom.variants[0].id,
        size: selectedBottom.variants[0].size,
        color: selectedBottom.colors[0],
        quantity: 1,
        price: selectedBottom.price,
        isCustomStitch: false
      });
    }

    onOpenCart();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadImageFile(file);
    if (!check.ok) {
      setToastMsg(
        check.reason === 'type'
          ? 'Please select a JPEG, PNG, or WEBP image.'
          : 'Image must be 5 MB or smaller.'
      );
      setTimeout(() => setToastMsg(null), 3000);
      return;
    }
    const url = URL.createObjectURL(file);
    setUploadedPhotoUrl(url);
    setModeOption('my_look');
  };

  const handleDeletePhoto = () => {
    setUploadedPhotoUrl(null);
    setModeOption('explore');
    setToastMsg('Uploaded private photo deleted.');
    setTimeout(() => setToastMsg(null), 2500);
  };

  const totalBundlePrice = (selectedTop?.price || 0) + (selectedBottom?.price || 0);
  const styleReason = selectedTop && selectedBottom
    ? `For ${selectedOccasion.toLowerCase()}, pair the ${selectedTop.colors[0]} ${selectedTop.category.toLowerCase()} with the ${selectedBottom.colors[0]} ${selectedBottom.category.toLowerCase()}. Your ${colorPreference.toLowerCase()} preference guides the palette; finish with ${accessoryPreference.toLowerCase()} and ${footwearPreference.toLowerCase()}.`
    : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 bg-[#1A1817] text-[#FAF7F2] text-xs px-4 py-3 rounded-2xl shadow-2xl border border-amber-500/40 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Signature Header Banner */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-amber-500/30">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-bold tracking-widest uppercase mb-2 border border-amber-500/30">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            TEJSTITCH INDIAN COUTURE VISUALIZER
          </div>
          <h1 className="font-editorial text-3xl font-bold text-white">AI Mix & Match Canvas</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Pair local-boutique pieces and tailor a styling suggestion by occasion, colour preference, and finishing details. This demo uses catalog data, not a connected AI model.
          </p>
        </div>

        {/* Mode Options Pill Switcher */}
        <div className="bg-[#2A2725] p-1.5 rounded-2xl border border-amber-500/30 flex gap-1 text-xs font-bold">
          <button
            onClick={() => setModeOption('explore')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              modeOption === 'explore' ? 'bg-amber-500 text-stone-900 shadow font-bold' : 'text-stone-300 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>EXPLORE MODE (Model)</span>
          </button>
          <button
            onClick={() => setModeOption('my_look')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              modeOption === 'my_look' ? 'bg-amber-500 text-stone-900 shadow font-bold' : 'text-stone-300 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5 text-stone-900" />
            <span>MY LOOK (Photo Reference)</span>
          </button>
        </div>
      </div>

      {/* 3-STEP PROGRESS INDICATOR STRIP */}
      <div className="grid grid-cols-3 gap-3 bg-white p-3 rounded-2xl border border-[#E6DEC9] text-xs font-bold text-center shadow-sm">
        <div className={`py-2 rounded-xl border transition-all ${modeOption === 'my_look' && uploadedPhotoUrl ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-stone-200 bg-[#FAF7F2] text-stone-700'}`}>
          01 YOUR CANVAS ({modeOption === 'explore' ? 'Catalog' : uploadedPhotoUrl ? 'Reference Added' : 'Add Reference'})
        </div>
        <div className="py-2 rounded-xl border border-amber-500 bg-amber-50 text-amber-900">
          02 BUILD OUTFIT (Top + Bottom)
        </div>
        <div className={`py-2 rounded-xl border transition-all ${previewResult ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-stone-200 bg-[#FAF7F2] text-stone-700'}`}>
          03 STYLE SUGGESTION (Demo)
        </div>
      </div>

      {/* Main Interactive Canvas Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Garment Pickers (Top & Bottom selector) - 4 Cols */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white p-4 rounded-3xl border border-[#E6DEC9] grid grid-cols-2 gap-3 text-xs shadow-sm">
            <label className="font-bold text-stone-700">
              OCCASION
              <select
                value={selectedOccasion}
                onChange={event => setSelectedOccasion(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {['Any occasion', ...Array.from(new Set(products.flatMap(product => product.occasions)))].map(occasion => (
                  <option key={occasion}>{occasion}</option>
                ))}
              </select>
            </label>
            <label className="font-bold text-stone-700">
              COLOUR MOOD
              <select
                value={colorPreference}
                onChange={event => setColorPreference(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {['Jewel tones', 'Warm earth', 'Soft neutrals', 'Bright contrast'].map(color => (
                  <option key={color}>{color}</option>
                ))}
              </select>
            </label>
            <label className="font-bold text-stone-700">
              ACCESSORY DIRECTION
              <select
                value={accessoryPreference}
                onChange={event => setAccessoryPreference(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {['Temple jewellery', 'Oxidised silver', 'Pearl accents', 'Embroidered clutch'].map(accessory => (
                  <option key={accessory}>{accessory}</option>
                ))}
              </select>
            </label>
            <label className="font-bold text-stone-700">
              FOOTWEAR DIRECTION
              <select
                value={footwearPreference}
                onChange={event => setFootwearPreference(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {['Kolhapuri mojris', 'Embroidered juttis', 'Classic sandals', 'Minimal heels'].map(shoe => (
                  <option key={shoe}>{shoe}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Top Picker */}
          <div className="bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-3 shadow-sm">
            <div className="flex justify-between items-center text-xs font-bold text-stone-900 border-b border-stone-100 pb-2">
              <span className="flex items-center gap-1.5 text-[#A93226]">
                <Layers className="w-4 h-4" /> SELECT TOP SILHOUETTE
              </span>
              <span className="text-[11px] text-stone-500">{selectedTop?.boutiqueName}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {tops.map((top) => (
                <button
                  key={top.id}
                  onClick={() => setSelectedTop(top)}
                  className={`relative rounded-2xl overflow-hidden border-2 transition-all h-24 ${
                    selectedTop?.id === top.id ? 'border-[#A93226] ring-2 ring-[#A93226]/30 scale-95 shadow' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={top.images.front} alt={top.name} className="w-full h-full object-cover" />
                  <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold p-1 truncate text-center">
                    ₹{top.price}
                  </div>
                </button>
              ))}
            </div>
            {selectedTop && (
              <p className="text-xs font-bold text-stone-900 line-clamp-1">{selectedTop.name}</p>
            )}
          </div>

          {/* Bottom Picker */}
          <div className="bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-3 shadow-sm">
            <div className="flex justify-between items-center text-xs font-bold text-stone-900 border-b border-stone-100 pb-2">
              <span className="flex items-center gap-1.5 text-amber-700">
                <Layers className="w-4 h-4" /> SELECT BOTTOM SILHOUETTE
              </span>
              <span className="text-[11px] text-stone-500">{selectedBottom?.boutiqueName}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {bottoms.map((bottom) => (
                <button
                  key={bottom.id}
                  onClick={() => setSelectedBottom(bottom)}
                  className={`relative rounded-2xl overflow-hidden border-2 transition-all h-24 ${
                    selectedBottom?.id === bottom.id ? 'border-amber-600 ring-2 ring-amber-600/30 scale-95 shadow' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={bottom.images.front} alt={bottom.name} className="w-full h-full object-cover" />
                  <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold p-1 truncate text-center">
                    ₹{bottom.price}
                  </div>
                </button>
              ))}
            </div>
            {selectedBottom && (
              <p className="text-xs font-bold text-stone-900 line-clamp-1">{selectedBottom.name}</p>
            )}
          </div>
        </div>

        {/* CENTER COLUMN: AI Visual Canvas Render - 5 Cols */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
          <div className="relative h-[430px] rounded-2xl overflow-hidden bg-stone-900 border border-stone-800 shadow-inner flex items-center justify-center">
            {isGenerating ? (
              <div className="text-center space-y-4 p-6 text-white">
                <Sparkles className="w-12 h-12 text-amber-400 animate-spin mx-auto" />
                <div className="space-y-1">
                  <h4 className="font-editorial text-lg font-bold">{generationStep}</h4>
                  <p className="text-xs text-stone-300">Using your selected occasion, colour mood, and catalog details</p>
                </div>
              </div>
            ) : previewResult ? (
              <img 
                src={previewResult.previewImageUrl} 
                alt="Catalog image used as a style reference" 
                className="w-full h-full object-cover transition-opacity duration-500"
              />
            ) : (
              <div className="text-center p-6 space-y-3 text-white">
                <Layers className="w-12 h-12 text-stone-500 mx-auto" />
                <h4 className="font-editorial text-base font-bold text-stone-200">Your style reference canvas</h4>
                <p className="text-xs text-stone-400 max-w-xs mx-auto">
                  Select garments to build a catalog-based styling suggestion.
                </p>
              </div>
            )}

            {/* MANDATORY DISCLAIMER BADGE */}
            <div className="absolute bottom-3 inset-x-3 bg-black/85 backdrop-blur-md text-stone-200 text-[10px] p-2.5 rounded-xl flex items-center gap-2 border border-white/10 shadow-lg">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{previewResult?.disclaimer || 'Demo mode: style suggestions use catalog colors and tags; no external AI model or virtual try-on is connected.'}</span>
            </div>
          </div>

          {/* SECTION 18: PATTERN & PALETTE AI COMPLEMENTARITY EXPLANATION */}
          {selectedTop && selectedBottom && (
            <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-300 space-y-1 text-xs text-amber-900">
              <div className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Style match · Demo recommendation</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                {styleReason} Use this as a starting point, then adjust the look to suit your occasion and personal style.
              </p>
            </div>
          )}

          {/* Action Row */}
          <div className="space-y-2">
            <button
              onClick={handleGeneratePreview}
              disabled={isGenerating}
              className="w-full py-3.5 bg-[#1A1817] hover:bg-stone-800 text-[#FAF7F2] text-xs font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              {previewResult ? 'REFRESH STYLE SUGGESTION' : 'GENERATE STYLE SUGGESTION'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={!previewResult}
                onClick={handleSaveLook}
                className="py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl border border-stone-200 transition-colors disabled:opacity-50"
              >
                Save Look to &ldquo;My Looks&rdquo;
              </button>

              <button
                onClick={handleBuyCompleteLook}
                className="py-2.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                BUY LOOK (₹{totalBundlePrice.toLocaleString()})
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Photo Vault & Bundle Breakdown - 3 Cols */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-3 shadow-sm">
            <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-emerald-600" />
              Photo Privacy Vault
            </h3>

            <p className="text-[11px] text-stone-600">
              The photo stays in this browser session. Demo styling does not analyze or send images to an AI service.
            </p>
            <p className="text-[10px] text-stone-500">
              Accessory and footwear choices are styling suggestions, not shoppable items in this demo catalog.
            </p>

            <div className="space-y-2 pt-1">
              <label className="block w-full py-2.5 px-3 bg-[#FAF7F2] hover:bg-stone-100 text-stone-800 text-xs font-semibold rounded-xl border border-dashed border-stone-300 text-center cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 inline mr-1.5 text-stone-500" />
                Add Local Reference Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>

              {uploadedPhotoUrl && (
                <div className="flex items-center justify-between p-2 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                  <span className="text-emerald-900 font-medium truncate max-w-[120px]">Custom Photo Loaded</span>
                  <button 
                    onClick={handleDeletePhoto}
                    className="p-1 text-rose-600 hover:bg-rose-100 rounded"
                    title="Delete Private Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bundle Price Summary */}
          <div className="bg-[#FAF7F2] p-4 rounded-3xl border border-[#E6DEC9] space-y-2">
            <h4 className="text-xs font-bold text-stone-900 uppercase">Outfit Items Summary</h4>
            <div className="text-[11px] space-y-1.5 text-stone-700">
              <div className="flex justify-between">
                <span>Top: {selectedTop?.name || 'None'}</span>
                <span className="font-bold">₹{selectedTop?.price || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Bottom: {selectedBottom?.name || 'None'}</span>
                <span className="font-bold">₹{selectedBottom?.price || 0}</span>
              </div>
              <div className="pt-2 border-t border-stone-300 flex justify-between text-xs font-bold text-stone-900">
                <span>Total Look Price:</span>
                <span className="text-[#A93226]">₹{totalBundlePrice.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
