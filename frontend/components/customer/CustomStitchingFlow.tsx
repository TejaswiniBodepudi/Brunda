'use client';

import React, { useEffect, useState } from 'react';
import { 
  Scissors, Upload, Sparkles, Check, ChevronRight, FileText, 
  UserCheck, MapPin, Star, ShieldCheck, ShoppingBag, Layers, Eye 
} from 'lucide-react';
import { store } from '@/lib/store';
import { aiEngine } from '@/lib/ai-engine';
import { Product, Tailor, DesignSpec } from '@/lib/types';

interface CustomStitchingFlowProps {
  initialProduct?: Product;
  onOpenMeasurementFlow: (designSpec: DesignSpec) => void;
}

export const CustomStitchingFlow: React.FC<CustomStitchingFlowProps> = ({
  initialProduct,
  onOpenMeasurementFlow
}) => {
  const tailors = store.getTailors();

  const [mode, setMode] = useState<'scratch' | 'inspiration' | 'customize_product'>(
    initialProduct ? 'customize_product' : 'scratch'
  );

  // Form Fields & Interactive Swatches (Section 16 & 17)
  const [garmentType, setGarmentType] = useState<string>(initialProduct?.category || 'Blouse');
  const [neckStyle, setNeckStyle] = useState('Sweetheart Neck');
  const [sleeveStyle, setSleeveStyle] = useState('Elbow Length (10 in)');
  const [lengthStyle, setLengthStyle] = useState('Standard (14 in)');
  const [fitType, setFitType] = useState('Padded Firm Fit');
  const [backDesign, setBackDesign] = useState('Deep U with Potli Tassels');
  const [fabricChoice, setFabricChoice] = useState(initialProduct?.fabric || 'Raw Silk Velvet');
  const [colorChoice, setColorChoice] = useState(initialProduct?.colors[0] || 'Crimson Red');
  const [embroideryDetails, setEmbroideryDetails] = useState('Heavy Gold Zardozi');
  const [borderStyle, setBorderStyle] = useState('Gold Zari Border');
  const [customerNotes, setCustomerNotes] = useState('');
  const [selectedTailor, setSelectedTailor] = useState<Tailor>(tailors[0]);
  const [inspirationImage, setInspirationImage] = useState<string | null>(
    initialProduct?.images.front || null
  );
  const [referenceImageData, setReferenceImageData] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [generatedSpec, setGeneratedSpec] = useState<DesignSpec | null>(null);
  const garmentTypes: Product['category'][] = ['Blouse', 'Kurti', 'Saree', 'Lehenga', 'Anarkali', 'Dress', 'Pants', 'Skirt'];
  const lengths = ['Short (above hip)', 'Standard (14 in)', 'Long (below hip)', 'Ankle length'];
  const fits = ['Comfort fit', 'Regular fit', 'Padded firm fit', 'Relaxed fit'];
  const backDesigns = ['Deep U with Potli Tassels', 'Keyhole with tie-back', 'Square back', 'High back'];
  const borders = ['Gold Zari Border', 'Contrast piping', 'Scalloped edge', 'No added border'];
  const colors = [
    { name: 'Crimson Red', hex: '#A93226' },
    { name: 'Indigo', hex: '#273C75' },
    { name: 'Emerald Green', hex: '#176B50' },
    { name: 'Terracotta', hex: '#B85C38' },
    { name: 'Ivory Cream', hex: '#F2ECE1' },
    { name: 'Muted Gold', hex: '#C5A34E' },
    ...(initialProduct?.colors
      .filter(name => !['Crimson Red', 'Indigo', 'Emerald Green', 'Terracotta', 'Ivory Cream', 'Muted Gold'].includes(name))
      .map(name => ({ name, hex: '#8A7362' })) || [])
  ];

  // Section 17 Visual Options Data
  const necklines = [
    { name: 'Sweetheart Neck', icon: '❤️' },
    { name: 'Boat Neck', icon: '⛵' },
    { name: 'Deep U Neck', icon: '∪' },
    { name: 'Square Cut', icon: '▢' },
    { name: 'Mandarin High Collar', icon: '👔' },
    { name: 'Halter Cut', icon: '✨' }
  ];

  const sleeves = [
    { name: 'Elbow Length (10 in)', desc: 'Traditional 10-inch fit' },
    { name: 'Short Sleeves (5 in)', desc: 'Casual 5-inch fit' },
    { name: 'Full Sleeves (21 in)', desc: 'Royal 21-inch coverage' },
    { name: 'Sleeveless', desc: 'Modern minimal strap' },
    { name: 'Cap Sleeves', desc: 'Petite shoulder cap' },
    { name: 'Puff Sleeves', desc: 'Vintage flared puff' }
  ];

  const embroideries = [
    { name: 'Heavy Gold Zardozi', priceAdd: 1200 },
    { name: 'Aari Hand Embroidery', priceAdd: 800 },
    { name: 'Lucknowi Chikankari', priceAdd: 600 },
    { name: 'Mirror & Beadwork', priceAdd: 950 },
    { name: 'Maggam Work', priceAdd: 1100 }
  ];

  const fabrics = [
    { name: 'Raw Silk Velvet', img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80' },
    { name: 'Banarasi Brocade Silk', img: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=400&q=80' },
    { name: 'Pochampally Cotton Ikat', img: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80' },
    { name: 'Pure Chanderi Silk', img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80' },
    ...(initialProduct && !['Raw Silk Velvet', 'Banarasi Brocade Silk', 'Pochampally Cotton Ikat', 'Pure Chanderi Silk'].includes(initialProduct.fabric)
      ? [{ name: initialProduct.fabric, img: initialProduct.images.fabric || initialProduct.images.front }]
      : [])
  ];

  // Dynamic Garment Preview Image (Section 16)
  const getPreviewImage = () => {
    if (inspirationImage?.startsWith('blob:')) return inspirationImage;
    if (initialProduct && fabricChoice === initialProduct.fabric) return initialProduct.images.front;
    if (fabricChoice.includes('Velvet')) return 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';
    if (fabricChoice.includes('Brocade')) return 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80';
    if (fabricChoice.includes('Ikat')) return 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80';
    return 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80';
  };

  const handleGenerateDesignCard = () => {
    const spec = aiEngine.generateDesignSpec(garmentType, {
      userId: store.getCurrentUser().id,
      neckStyle,
      sleeveStyle,
      lengthStyle,
      fitType,
      backDesign,
      fabricChoice,
      colorChoice,
      embroideryDetails: `${embroideryDetails} with ${borderStyle}`,
      specialInstructions: customerNotes,
      referenceImages: referenceImageData
        ? [referenceImageData]
        : initialProduct
          ? [initialProduct.images.front]
          : [],
      selectedTailorId: selectedTailor.id,
      estimatedPrice: stitchingQuote
    });

    setGeneratedSpec(spec);
  };

  const handleInspirationUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Choose an image file to use as a design reference.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setUploadError('Reference images must be smaller than 1 MB for this local demo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setUploadError('Unable to read this image. Choose another file.');
        return;
      }
      setReferenceImageData(reader.result);
      setInspirationImage(URL.createObjectURL(file));
    };
    reader.onerror = () => setUploadError('Unable to read this image. Choose another file.');
    reader.readAsDataURL(file);
  };

  const tailorStartingPrice = Number(selectedTailor.priceRange.match(/[\d,]+/)?.[0]?.replace(/,/g, '')) || 1000;
  const embroideryPrice = embroideries.find(option => option.name === embroideryDetails)?.priceAdd || 0;
  const stitchingQuote = tailorStartingPrice + embroideryPrice;

  useEffect(() => () => {
    if (inspirationImage?.startsWith('blob:')) URL.revokeObjectURL(inspirationImage);
  }, [inspirationImage]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* SECTION 16: DIGITAL DESIGN STUDIO HEADER */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-amber-500/30">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-bold tracking-widest uppercase border border-amber-500/30 mb-2">
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            TEJSTITCH DIGITAL TAILORING STUDIO
          </div>
          <h1 className="font-editorial text-3xl font-bold text-white">YOUR DIGITAL DESIGN STUDIO</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Configure custom necklines, back cuts, sleeve lengths, fabric swatches & embroidery details. We generate a structured <strong>Tejstitch Design Card</strong> for master tailors.
          </p>
        </div>
      </div>

      {/* 5-STEP GUIDED WORKFLOW HEADER */}
      <div className="grid grid-cols-5 gap-2 bg-white p-3 rounded-2xl border border-[#E6DEC9] text-[11px] font-bold text-center shadow-sm">
        <div className="py-2.5 rounded-xl bg-[#1A1817] text-amber-300 border border-amber-500/30">
          01 DESIGN STUDIO
        </div>
        <div className={`py-2.5 rounded-xl border transition-all ${generatedSpec ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-[#FAF7F2] text-stone-500 border-stone-200'}`}>
          02 MEASURE
        </div>
        <div className="py-2.5 rounded-xl bg-[#FAF7F2] text-stone-500 border border-stone-200">
          03 TAILOR
        </div>
        <div className="py-2.5 rounded-xl bg-[#FAF7F2] text-stone-500 border border-stone-200">
          04 STITCH
        </div>
        <div className="py-2.5 rounded-xl bg-[#FAF7F2] text-stone-500 border border-stone-200">
          05 DELIVER
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT FORM: Design Choices & Visual Swatches (7 Cols) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-5 shadow-sm">
          <h2 className="font-editorial text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
            1. Configure Garment & Visual Swatches
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-bold text-stone-700">
              GARMENT TYPE
              <select
                value={garmentType}
                onChange={event => setGarmentType(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {garmentTypes.map(type => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-stone-700">
              GARMENT LENGTH
              <select
                value={lengthStyle}
                onChange={event => setLengthStyle(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {lengths.map(length => <option key={length}>{length}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-stone-700">
              FIT PREFERENCE
              <select
                value={fitType}
                onChange={event => setFitType(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {fits.map(fit => <option key={fit}>{fit}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-stone-700">
              BACK DESIGN
              <select
                value={backDesign}
                onChange={event => setBackDesign(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
              >
                {backDesigns.map(design => <option key={design}>{design}</option>)}
              </select>
            </label>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-bold text-stone-700">COLOUR PREFERENCE</legend>
            <div className="flex flex-wrap gap-2">
              {colors.map(color => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setColorChoice(color.name)}
                  aria-pressed={colorChoice === color.name}
                  className={`flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${
                    colorChoice === color.name ? 'border-[#A93226] bg-rose-50 text-stone-900' : 'border-[#E6DEC9] bg-white text-stone-700'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} />
                  {color.name}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Fabric Choice Swatches (Section 16) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700">FABRIC SELECTION</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {fabrics.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setFabricChoice(f.name)}
                  aria-pressed={fabricChoice === f.name}
                  className={`p-2 rounded-2xl border-2 transition-all space-y-1 text-center ${
                    fabricChoice === f.name ? 'border-[#A93226] bg-rose-50/50 shadow' : 'border-[#E6DEC9] bg-[#FAF7F2]'
                  }`}
                >
                  <img src={f.img} alt={f.name} className="w-full h-16 object-cover rounded-xl" />
                  <span className="text-[10px] font-bold text-stone-900 block leading-tight">{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Neckline Cards (Section 17) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700">NECKLINE STYLE</label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {necklines.map((n) => (
                <button
                  key={n.name}
                  type="button"
                  onClick={() => setNeckStyle(n.name)}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all flex items-center gap-1.5 ${
                    neckStyle === n.name ? 'bg-[#1A1817] text-white border-[#1A1817]' : 'bg-[#FAF7F2] text-stone-800 border-[#E6DEC9]'
                  }`}
                >
                  <span className="text-base">{n.icon}</span>
                  <span className="text-[11px]">{n.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sleeves Cards (Section 17) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700">SLEEVE STYLE & LENGTH</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {sleeves.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setSleeveStyle(s.name)}
                  className={`p-2.5 rounded-xl border text-left font-bold transition-all ${
                    sleeveStyle === s.name ? 'bg-[#1A1817] text-white border-[#1A1817]' : 'bg-[#FAF7F2] text-stone-800 border-[#E6DEC9]'
                  }`}
                >
                  <span className="block text-[11px]">{s.name}</span>
                  <span className="text-[9px] font-normal opacity-75 block">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Embroidery Cards (Section 17) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700">EMBROIDERY & CRAFT DETAILS</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-bold">
              {embroideries.map((e) => (
                <button
                  key={e.name}
                  type="button"
                  onClick={() => setEmbroideryDetails(e.name)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    embroideryDetails === e.name ? 'bg-amber-500 text-stone-900 border-amber-500 shadow' : 'bg-[#FAF7F2] text-stone-800 border-[#E6DEC9]'
                  }`}
                >
                  <span className="block text-[11px]">{e.name}</span>
                  <span className="text-[9px] font-normal opacity-75 block">+₹{e.priceAdd}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-bold text-stone-700">
            BORDER FINISH
            <select
              value={borderStyle}
              onChange={event => setBorderStyle(event.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-2.5 font-medium"
            >
              {borders.map(border => <option key={border}>{border}</option>)}
            </select>
          </label>

          <label className="block text-xs font-bold text-stone-700">
            SPECIAL INSTRUCTIONS
            <textarea
              value={customerNotes}
              onChange={event => setCustomerNotes(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Share comfort, lining, or finish preferences for your tailor."
              className="mt-1 w-full resize-y rounded-xl border border-[#E6DEC9] bg-[#FAF7F2] p-3 font-medium"
            />
            <span className="mt-1 block text-[10px] font-normal text-stone-500">{customerNotes.length}/500 characters</span>
          </label>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700" htmlFor="design-reference">
              DESIGN REFERENCE IMAGE <span className="font-normal text-stone-500">(optional, up to 1 MB for local demo storage)</span>
            </label>
            <input
              id="design-reference"
              type="file"
              accept="image/*"
              onChange={handleInspirationUpload}
              className="block w-full rounded-xl border border-dashed border-[#C5A880] bg-[#FAF7F2] p-3 text-xs text-stone-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1A1817] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
            />
            {uploadError && <p role="alert" className="text-xs text-rose-700">{uploadError}</p>}
            {inspirationImage && inspirationImage.startsWith('blob:') && (
              <div className="flex items-center gap-3 rounded-xl border border-[#E6DEC9] bg-white p-2">
                <img src={inspirationImage} alt="Uploaded design reference preview" className="h-16 w-14 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setInspirationImage(null);
                    setReferenceImageData(null);
                  }}
                  className="text-xs font-semibold text-[#A93226] underline"
                >
                  Remove reference
                </button>
              </div>
            )}
          </div>

          {/* Master Tailor Picker */}
          <div className="pt-2 space-y-2">
            <label className="block text-xs font-bold text-stone-700">SELECT MASTER TAILOR</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tailors.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTailor(t)}
                  aria-pressed={selectedTailor.id === t.id}
                  className={`p-3 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
                    selectedTailor.id === t.id ? 'border-[#A93226] bg-rose-50/50' : 'border-[#E6DEC9] bg-white'
                  }`}
                >
                  <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full object-cover border" />
                  <div className="text-xs">
                    <h4 className="font-bold text-stone-900">{t.name}</h4>
                    <p className="text-[10px] text-stone-500">{t.location}</p>
                    <span className="text-[10px] font-bold text-amber-700">★ {t.rating} ({t.turnaroundTime})</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerateDesignCard}
            className="w-full py-3 bg-[#1A1817] hover:bg-stone-800 text-[#FAF7F2] text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4 text-amber-300" />
            GENERATE TEJSTITCH DESIGN CARD
          </button>
        </div>

        {/* RIGHT PREVIEW: LARGE GARMENT PREVIEW & LIVE DESIGN SUMMARY (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FAF7F2] p-6 rounded-3xl border-2 border-[#A93226] shadow-fashion space-y-4 relative">
            {/* Dynamic Garment Image Preview (Section 16) */}
            <div className="relative h-64 rounded-2xl overflow-hidden border border-[#E6DEC9] bg-stone-900 shadow">
              <img 
                src={getPreviewImage()} 
                alt="Dynamic Garment Preview"
                className="w-full h-full object-cover transition-all duration-500"
              />
              <div className="absolute top-3 left-3 bg-[#1A1817]/90 text-amber-300 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full backdrop-blur-md">
                LIVE PREVIEW: {fabricChoice}
              </div>
            </div>

            <div className="flex justify-between items-center border-b border-[#E6DEC9] pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#A93226] font-bold">
                  TEJSTITCH DESIGN CARD #TS8921
                </span>
                <h3 className="font-editorial text-lg font-bold text-stone-900">YOUR DESIGN SUMMARY</h3>
              </div>
              <span className="bg-[#1A1817] text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-full">
              Demo specification
              </span>
            </div>

            <div className="space-y-2 text-xs text-stone-800 font-medium">
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Garment Category:</span>
                <span className="font-bold text-stone-900">{garmentType}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Fabric Choice:</span>
                <span className="font-bold text-stone-900">{fabricChoice}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Neckline Cut:</span>
                <span className="font-bold text-stone-900">{neckStyle}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Sleeves Style:</span>
                <span className="font-bold text-stone-900">{sleeveStyle}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Length & fit:</span>
                <span className="font-bold text-stone-900 text-right">{lengthStyle} · {fitType}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Colour & back:</span>
                <span className="font-bold text-stone-900 text-right">{colorChoice} · {backDesign}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Embroidery Work:</span>
                <span className="font-bold text-stone-900 text-right">{embroideryDetails} · {borderStyle}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Selected Tailor:</span>
                <span className="font-bold text-stone-900 text-right">{selectedTailor.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-200">
                <span className="text-stone-500">Estimated stitching quote:</span>
                <span className="font-bold text-[#A93226] text-sm">₹{stitchingQuote.toLocaleString()}</span>
              </div>
              {customerNotes && <p className="pt-1 text-[11px] text-stone-600">Instructions: {customerNotes}</p>}
            </div>

            {generatedSpec ? (
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Design Card Attached! Ready for measurements.</span>
                </div>

                <button
                  onClick={() => onOpenMeasurementFlow(generatedSpec)}
                  className="w-full py-3.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  PROCEED TO GUIDED MEASUREMENTS <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-stone-500 italic text-center pt-2">
                Click &ldquo;Generate Tejstitch Design Card&rdquo; to lock parameters and proceed to measurements.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
