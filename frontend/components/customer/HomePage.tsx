'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Scissors, ShoppingBag, Store, Search, ArrowRight, 
  Share2, Heart, Star, CheckCircle, Shield, Truck, ChevronRight, 
  Compass, Eye, Zap, Layers, MapPin
} from 'lucide-react';
import { store } from '@/lib/store';
import { Product, Boutique, Collection, SavedOutfit } from '@/lib/types';

interface HomePageProps {
  onSelectProduct: (product: Product) => void;
  onSelectBoutique: (boutique: Boutique) => void;
  onNavigate: (tab: string) => void;
  onSearch: (query: string) => void;
  onOpenMixMatch: () => void;
  onOpenCustomStitch: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onSelectProduct,
  onSelectBoutique,
  onNavigate,
  onSearch,
  onOpenMixMatch,
  onOpenCustomStitch
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string>('Telangana');

  // Wishlist heart state
  const [likedProductIds, setLikedProductIds] = useState<Record<string, boolean>>({});

  // Festive Campaign State (Section 25)
  const [festiveCampaign, setFestiveCampaign] = useState<'Diwali' | 'Wedding' | 'Navratri' | 'SouthIndian'>('Diwali');

  useEffect(() => {
    const update = () => {
      setProducts([...store.getProducts()]);
      setBoutiques([...store.getBoutiques()]);
      setCollections([...store.getCollections()]);
    };
    update();
    return store.subscribe(update);
  }, []);

  const toggleHeart = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    setLikedProductIds(prev => ({ ...prev, [productId]: !prev[productId] }));
  };

  const handleShareCollection = (col: Collection) => {
    const url = store.generateShareableWhatsAppLink(col);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setShareToast(`WhatsApp share link generated for "${col.name}"!`);
      setTimeout(() => setShareToast(null), 3500);
    }
    window.open(url, '_blank');
  };

  // Section 9: CRAFTS OF INDIA
  const indianCrafts = [
    {
      name: 'Pochampally Ikat',
      regionalScript: 'పోచంపల్లి',
      region: 'Telangana, India',
      description: 'Geometric patterns woven through a distinctive resist-dyeing silk & cotton technique.',
      tag: 'Geometric Handloom',
      image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Royal Zardozi',
      regionalScript: 'ज़र्दोज़ी',
      region: 'Hyderabad, India',
      description: 'Handcrafted metallic gold thread & bead embroidery on rich crimson velvet.',
      tag: 'Bridal Couture',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Banarasi Brocade',
      regionalScript: 'बनारसी',
      region: 'Varanasi, Uttar Pradesh',
      description: 'Fine silk weaving adorned with silver and gold zari metallic flora motifs.',
      tag: 'Heritage Silk',
      image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Kanjeevaram Pure Zari',
      regionalScript: 'காஞ்சீபுரம்',
      region: 'Kanchipuram, Tamil Nadu',
      description: 'Heavy mulberry silk sarees woven with contrasting temple borders & zari.',
      tag: 'South Indian Wedding',
      image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Lucknowi Chikankari',
      regionalScript: 'चिकनकारी',
      region: 'Lucknow, Uttar Pradesh',
      description: 'Delicate white thread shadow embroidery on organza, cotton & georgette.',
      tag: 'Pastel Embroidery',
      image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Kalamkari Painting',
      regionalScript: 'కలంకారీ',
      region: 'Andhra Pradesh, India',
      description: 'Hand-block printed and pen-painted organic cotton with natural vegetable dyes.',
      tag: 'Artisanal Cotton',
      image: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80'
    }
  ];

  // Section 10: REGION-BASED DISCOVERY
  const regionsData: Record<string, { craft: string; desc: string; heroBoutique: string }> = {
    Telangana: { craft: 'Pochampally Ikkat & Hyderabadi Zardozi', desc: 'Renowned for geometric resist-dye weaving & Nizami royal velvet embroidery.', heroBoutique: 'Zari & Silk Studio (Banjara Hills)' },
    'Andhra Pradesh': { craft: 'Srikalahasti Kalamkari & Mangalagiri', desc: 'Hand-painted natural dye textiles and crisp metallic zari borders.', heroBoutique: 'KalaKriti Handlooms (Gachibowli)' },
    'Tamil Nadu': { craft: 'Kanchipuram Silk & Madurai Cotton', desc: 'Lustrous mulberry silk with heavy gold zari borders woven for bridal drapes.', heroBoutique: 'Nizam Heritage Couture (Jubilee Hills)' },
    Karnataka: { craft: 'Mysore Silk & Ilkal Sarees', desc: 'Lightweight butter-soft silk drapes and kasuti needlework accents.', heroBoutique: 'Atelier Maya (Indiranagar)' },
    Kerala: { craft: 'Kasavu Handloom & Temple Borders', desc: 'Minimal off-white woven cotton drapes with signature gold borders.', heroBoutique: 'KalaKriti Handlooms' },
    Rajasthan: { craft: 'Bandhani & Gota Patti Work', desc: 'Vibrant tie-and-dye silks with metallic applique lace embroidery.', heroBoutique: 'Zari & Silk Studio' }
  };

  // Section 19: CURATED INDIAN AI LOOK COLLECTIONS
  const aiCuratedCollections = [
    { title: 'Hyderabad Festive Edit', craft: 'Zardozi Velvet + Brocade Skirt', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80' },
    { title: 'South Indian Wedding', craft: 'Kanjeevaram Silk + Temple Zari', image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80' },
    { title: 'Modern Pochampally', craft: 'Geometric Ikkat Kurti + Linen Trouser', image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80' },
    { title: 'Minimal Chikankari', craft: 'Ivory Shadow Thread Work Tunic', image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80' }
  ];

  return (
    <div className="space-y-16 pb-24">
      {/* Toast Notification */}
      {shareToast && (
        <div className="fixed top-20 right-4 z-50 bg-[#1A1817] text-[#FAF7F2] text-xs px-4 py-3 rounded-2xl shadow-2xl border border-amber-500/40 flex items-center gap-2 animate-fade-in">
          <Share2 className="w-4 h-4 text-amber-400" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* SECTION 7: CINEMATIC HERO SECTION */}
      <section className="relative overflow-hidden bg-textile-dark text-[#FAF7F2] rounded-3xl mx-4 sm:mx-6 lg:mx-8 shadow-2xl border border-amber-500/20">
        <div className="absolute inset-0 z-0 opacity-40 mix-blend-overlay">
          <img 
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80" 
            alt="Indian Fashion Background" 
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT: Text & Primary Action Buttons */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-mono text-[11px] font-bold tracking-widest uppercase">
                CRAFTED HERE. STYLED BY YOU.
              </span>
            </div>

            {/* Distinctive Brand Headline (Section 7) */}
            <h1 className="font-editorial text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight">
              TEJSTITCH —<br />
              DISCOVER INDIAN FASHION.<br />
              <span className="italic font-normal text-amber-200">MAKE IT YOURS.</span>
            </h1>

            {/* Section 7 Supporting Line */}
            <p className="text-stone-300 text-xs sm:text-sm max-w-xl leading-relaxed font-sans">
              From local boutiques to custom tailoring, discover, style, and create fashion made around you.
            </p>

            {/* Quick NLP Search Input */}
            <div className="max-w-md pt-1">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  onSearch(searchQuery);
                }}
                className="relative"
              >
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search crimson velvet blouses, Pochampally tunics..."
                  className="w-full bg-[#FAF7F2] text-stone-900 placeholder-stone-500 text-xs sm:text-sm rounded-full pl-11 pr-28 py-3.5 shadow-2xl border-none focus:ring-2 focus:ring-amber-500 font-medium"
                />
                <Search className="w-5 h-5 text-stone-400 absolute left-4 top-3.5" />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold px-5 py-2 rounded-full transition-all shadow"
                >
                  Search
                </button>
              </form>
            </div>

            {/* Section 7 Primary CTAs with Subtle Stitched Thread Animation */}
            <div className="pt-2 flex flex-wrap gap-3 text-xs sm:text-sm font-bold">
              <button 
                onClick={() => onNavigate('discover')}
                className="px-6 py-3.5 rounded-full bg-[#FAF7F2] text-stone-900 hover:bg-stone-200 transition-all flex items-center gap-2 shadow-lg hover:scale-105"
              >
                <ShoppingBag className="w-4 h-4 text-[#A93226]" />
                EXPLORE COLLECTIONS
              </button>

              <button 
                onClick={onOpenMixMatch}
                className="px-6 py-3.5 rounded-full bg-amber-500 hover:bg-amber-600 text-stone-900 transition-all flex items-center gap-2 shadow-lg hover:scale-105"
              >
                <Sparkles className="w-4 h-4 text-stone-900" />
                CREATE YOUR LOOK
              </button>

              <button 
                onClick={onOpenCustomStitch}
                className="px-5 py-3.5 rounded-full bg-stone-800/90 hover:bg-stone-700 text-amber-200 border border-amber-500/30 transition-all flex items-center gap-2"
              >
                <Scissors className="w-4 h-4 text-[#A93226]" />
                Bespoke Stitching
              </button>
            </div>
          </div>

          {/* RIGHT: Fashion Visual Composition */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-sm h-96 sm:h-[440px] rounded-3xl overflow-hidden border-2 border-amber-500/40 shadow-2xl bg-stone-900">
              <img 
                src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80" 
                alt="Indian Fashion Model"
                className="w-full h-full object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

              {/* Badges */}
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg text-[11px] font-bold text-stone-900 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-[#A93226]" />
                <span>Local boutiques in Hyderabad</span>
              </div>

              <div className="absolute bottom-4 right-4 bg-[#1A1817]/90 text-amber-300 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg text-[11px] font-bold flex items-center gap-1.5 border border-amber-500/30">
                <Scissors className="w-3.5 h-3.5 text-amber-400" />
                <span>Measurements saved for a personal fit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: CRAFTS OF INDIA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#A93226] uppercase tracking-widest">
              <Compass className="w-3.5 h-3.5 text-[#A93226]" />
              AUTHENTIC TEXTILE HERITAGE
            </div>
            <h2 className="font-editorial text-3xl font-bold text-stone-900 mt-0.5">Crafts of India</h2>
            <p className="text-xs text-stone-600">Discover handloom techniques and artisan embroideries from across Indian regions.</p>
          </div>

          <button 
            onClick={() => onNavigate('discover')}
            className="text-xs font-bold text-[#A93226] hover:underline flex items-center gap-1"
          >
            Explore All Crafts <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {indianCrafts.map((craft) => (
            <div 
              key={craft.name}
              onClick={() => onNavigate('discover')}
              className="group bg-white rounded-3xl overflow-hidden border border-[#E6DEC9] hover:border-[#C5A880] shadow-sm hover:shadow-fashion transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="relative h-48 overflow-hidden bg-stone-100">
                <img 
                  src={craft.image} 
                  alt={craft.name} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 bg-[#1A1817]/90 text-amber-300 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full backdrop-blur-md">
                  {craft.tag}
                </div>
                <div className="absolute top-3 right-3 bg-white/90 text-stone-900 text-xs font-bold px-2.5 py-0.5 rounded-full font-regional">
                  {craft.regionalScript}
                </div>
              </div>

              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-widest">
                    {craft.region}
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900 group-hover:text-[#A93226] transition-colors">
                    {craft.name}
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">{craft.description}</p>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs font-bold">
                  <span className="text-[#A93226]">Explore Craft Collection</span>
                  <ArrowRight className="w-4 h-4 text-[#A93226] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 10: EXPLORE INDIA THROUGH FASHION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-[#1A1817] text-[#FAF7F2] p-6 sm:p-8 rounded-3xl shadow-xl space-y-6 border border-amber-900/30">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-800 pb-4">
            <div>
              <span className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-widest">
                INTERACTIVE REGIONAL DISCOVERY
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mt-0.5">Explore India Through Fashion</h2>
            </div>
            <span className="text-xs text-stone-400 font-mono">12 Fashion Hubs & Local Boutiques</span>
          </div>

          {/* Regional Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {Object.keys(regionsData).map((reg) => (
              <button
                key={reg}
                onClick={() => setSelectedRegion(reg)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
                  selectedRegion === reg 
                    ? 'bg-amber-400 text-stone-900 shadow' 
                    : 'bg-[#2A2725] text-stone-300 hover:bg-[#383431] border border-stone-800'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          {/* Region Card Active Display */}
          <div className="p-6 bg-[#252220] rounded-2xl border border-stone-800 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2 space-y-2">
              <span className="text-[10px] font-mono text-amber-300 uppercase font-bold tracking-widest">
                SELECTED REGION: {selectedRegion}
              </span>
              <h3 className="font-editorial text-2xl font-bold text-white">
                {regionsData[selectedRegion]?.craft}
              </h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                {regionsData[selectedRegion]?.desc}
              </p>
              <p className="text-xs font-bold text-amber-400 pt-1">
                Featured Partner: {regionsData[selectedRegion]?.heroBoutique}
              </p>
            </div>

            <button
              onClick={() => onNavigate('discover')}
              className="w-full py-3.5 bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              Browse {selectedRegion} Boutiques <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 12 & 13: DISCOVER BOUTIQUE COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase tracking-widest">
              LOCAL STOREFRONT MARKETPLACE
            </span>
            <h2 className="font-editorial text-3xl font-bold text-stone-900 mt-0.5">Discover Boutique Collections</h2>
            <p className="text-xs text-stone-600">Browse ready-made clothing uploaded directly by neighborhood boutiques.</p>
          </div>
          <button 
            onClick={() => onNavigate('discover')}
            className="text-xs font-bold text-[#A93226] hover:underline flex items-center gap-1"
          >
            Explore All Storefronts <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {boutiques.map((btq) => (
            <div 
              key={btq.id}
              onClick={() => onSelectBoutique(btq)}
              className="bg-white rounded-3xl border border-[#E6DEC9] p-5 hover:shadow-fashion transition-all cursor-pointer space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img 
                    src={btq.logo} 
                    alt={btq.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-[#E6DEC9]"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      {btq.name}
                      {btq.isVerified && <CheckCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />}
                    </h4>
                    <p className="text-[11px] text-stone-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#A93226]" /> {btq.location}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-stone-600 line-clamp-2">{btq.description}</p>
              </div>

              <div className="pt-3 border-t border-stone-100 space-y-2">
                <div className="flex justify-between items-center text-[10px] font-mono font-bold text-stone-600">
                  <span>24 Ready-to-wear pieces</span>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Ready Today</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-stone-500">{btq.followersCount} Followers</span>
                  <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    ★ {btq.rating} ({btq.reviewsCount})
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 19: SIGNATURE AI LOOK COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-[#FAF7F2] p-6 sm:p-8 rounded-3xl border-2 border-amber-500/40 space-y-6 shadow-sm">
          <div className="flex justify-between items-center border-b border-[#E6DEC9] pb-3">
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-800 uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                SIGNATURE AI CURATION
              </div>
              <h2 className="font-editorial text-2xl font-bold text-stone-900 mt-0.5">Indian AI Look Collections</h2>
            </div>
            <button
              onClick={onOpenMixMatch}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-stone-900 text-xs font-bold rounded-full shadow transition-all flex items-center gap-1.5"
            >
              Open Mix & Match Canvas
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {aiCuratedCollections.map((col) => (
              <div 
                key={col.title}
                onClick={onOpenMixMatch}
                className="bg-white rounded-2xl overflow-hidden border border-[#E6DEC9] hover:border-amber-500 cursor-pointer shadow-sm hover:shadow-fashion transition-all p-3 space-y-2"
              >
                <img src={col.image} alt={col.title} className="w-full h-40 object-cover rounded-xl" />
                <h4 className="font-editorial font-bold text-stone-900 text-sm">{col.title}</h4>
                <p className="text-[11px] text-stone-500 font-mono">{col.craft}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
