'use client';

import React, { useState, useEffect } from 'react';
import { 
  Filter, Search, SlidersHorizontal, Heart, Star, Scissors, 
  MapPin, Clock, Tag, Check, RefreshCw, ShoppingBag, Sparkles, Eye,
  Compass, ShieldCheck, Layers
} from 'lucide-react';
import { store } from '@/lib/store';
import { aiEngine } from '@/lib/ai-engine';
import { Product, Boutique } from '@/lib/types';

interface DiscoveryFeedProps {
  onSelectProduct: (product: Product) => void;
  onOpenMixMatch: () => void;
  initialQuery?: string;
  initialBoutiqueId?: string;
}

export const DiscoveryFeed: React.FC<DiscoveryFeedProps> = ({ 
  onSelectProduct, 
  onOpenMixMatch,
  initialQuery = '',
  initialBoutiqueId = 'All'
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);

  // Filter States
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCraftRegion, setSelectedCraftRegion] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [selectedOccasion, setSelectedOccasion] = useState<string>('All');
  const [selectedBoutiqueId, setSelectedBoutiqueId] = useState<string>(initialBoutiqueId);
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [onlyNearby, setOnlyNearby] = useState<boolean>(false);
  const [onlyReadyToday, setOnlyReadyToday] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'trending' | 'newest' | 'price_low' | 'price_high'>('trending');

  // Wishlist heart state
  const [likedProductIds, setLikedProductIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setProducts(store.getProducts());
    setBoutiques(store.getBoutiques());
  }, []);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
      const parsed = aiEngine.parseSearchQuery(initialQuery);
      if (parsed.category) setSelectedCategory(parsed.category);
      if (parsed.maxPrice) setMaxPrice(parsed.maxPrice);
      if (parsed.occasion) setSelectedOccasion(parsed.occasion);
      if (parsed.locationNearMe) setOnlyNearby(true);
    }
  }, [initialQuery]);

  const categoryLabels: Record<string, string> = {
    All: 'All',
    Blouse: 'Blouses',
    Kurti: 'Kurtis',
    Skirt: 'Skirts & Lehengas',
    Anarkali: 'Anarkalis',
    Dress: 'Indo-western',
    Pants: 'Trousers'
  };
  const availableCategories = Array.from(new Set(products.map(product => product.category)));
  const categories = [
    'All',
    ...['Blouse', 'Kurti', 'Skirt', 'Anarkali', 'Dress', 'Pants'].filter(category =>
      availableCategories.includes(category as Product['category'])
    )
  ];

  const craftRegions = [
    { name: 'All', icon: '✨' },
    { name: 'Hyderabad', craft: 'Zardozi & Pearl Work', icon: '🏛️' },
    { name: 'Varanasi', craft: 'Banarasi Brocade Silk', icon: '🕉️' },
    { name: 'Kanchipuram', craft: 'Kanjeevaram Pure Zari Silk', icon: '🧵' },
    { name: 'Pochampally', craft: 'Geometric Ikkat Weave', icon: '💎' },
    { name: 'Lucknow', craft: 'Chikankari Handwork', icon: '🌿' },
    { name: 'Jaipur', craft: 'Bandhani & Gota Patti', icon: '🌸' },
    { name: 'Kutch', craft: 'Ajrakh Block Print', icon: '🐪' },
    { name: 'Punjab', craft: 'Phulkari Embroidery', icon: '🌾' }
  ];

  const sizes = ['All', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom Fit'];
  const occasions = ['All', 'Wedding', 'Festive', 'Party Wear', 'Casual', 'Office Wear'];

  const toggleHeart = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    setLikedProductIds(prev => ({ ...prev, [productId]: !prev[productId] }));
  };

  // Dynamic Filtering Logic
  const filteredProducts = products.filter(prod => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const textMatch = 
        prod.name.toLowerCase().includes(q) ||
        prod.description.toLowerCase().includes(q) ||
        prod.boutiqueName.toLowerCase().includes(q) ||
        prod.craft.toLowerCase().includes(q) ||
        prod.fabric.toLowerCase().includes(q) ||
        prod.region.toLowerCase().includes(q) ||
        prod.location.toLowerCase().includes(q) ||
        prod.occasions.some(occasion => occasion.toLowerCase().includes(q)) ||
        prod.colors.some(color => color.toLowerCase().includes(q)) ||
        prod.tags.some(t => t.toLowerCase().includes(q));
      if (!textMatch) return false;
    }

    if (selectedCategory !== 'All') {
      if (prod.category !== selectedCategory) return false;
    }

    if (selectedCraftRegion !== 'All') {
      const boutique = store.getBoutiqueById(prod.boutiqueId);
      const regionMatch = 
        prod.description.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        prod.tags.some(t => t.toLowerCase().includes(selectedCraftRegion.toLowerCase())) ||
        prod.name.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        prod.craft.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        prod.region.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        prod.location.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        boutique?.city.toLowerCase().includes(selectedCraftRegion.toLowerCase()) ||
        boutique?.location.toLowerCase().includes(selectedCraftRegion.toLowerCase());
      if (!regionMatch) return false;
    }

    if (selectedOccasion !== 'All' && !prod.occasions.includes(selectedOccasion)) return false;
    if (selectedBoutiqueId !== 'All' && prod.boutiqueId !== selectedBoutiqueId) return false;

    if (selectedSize !== 'All') {
      const size = selectedSize === 'Custom Fit' ? 'Custom' : selectedSize;
      const hasSize = prod.variants.some(v => v.size === size && v.quantity > 0);
      if (!hasSize) return false;
    }

    if (prod.price > maxPrice) return false;
    if (onlyReadyToday && !prod.readyToWear) return false;
    if (onlyNearby) {
      const customerCity = store.getCurrentUser().city;
      const boutique = store.getBoutiqueById(prod.boutiqueId);
      if (!boutique?.city || boutique.city.toLowerCase() !== customerCity.toLowerCase()) return false;
    }

    return true;
  }).sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === 'price_low') return a.price - b.price;
    if (sortBy === 'price_high') return b.price - a.price;
    return b.rating - a.rating;
  });

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedCraftRegion('All');
    setSelectedSize('All');
    setSelectedOccasion('All');
    setSelectedBoutiqueId('All');
    setMaxPrice(15000);
    setOnlyNearby(false);
    setOnlyReadyToday(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-[#E6DEC9] shadow-sm">
        <div>
          <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase tracking-widest">
            INDIAN FASHION TECH MARKETPLACE
          </span>
          <h1 className="font-editorial text-3xl font-bold text-stone-900 mt-0.5">Discover Fashion. Make It Yours.</h1>
          <p className="text-xs text-stone-600 mt-1">Explore ready-to-wear & custom-stitch fashion from verified local Indian boutiques & master tailors.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="NLP search e.g. crimson velvet blouse under 4000"
              className="w-full bg-[#FAF7F2] text-xs rounded-full pl-9 pr-4 py-2.5 border border-[#E6DEC9] focus:outline-none focus:border-[#C5A880]"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          </div>

          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="bg-[#FAF7F2] text-xs font-bold rounded-full px-3.5 py-2.5 border border-[#E6DEC9] text-stone-800"
          >
            <option value="trending">Sort: Trending</option>
            <option value="newest">Sort: New Arrivals</option>
            <option value="price_low">Price: Low to High</option>
            <option value="price_high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* SECTION 15: EXPLORE BY CRAFT REGIONAL SELECTOR */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-5 sm:p-6 rounded-3xl space-y-3 shadow-lg">
        <div className="flex justify-between items-center border-b border-stone-800 pb-2">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" />
            <h3 className="font-editorial text-base font-bold text-white">Explore by Craft & Heritage Region</h3>
          </div>
          <span className="text-[10px] font-mono text-amber-300 font-bold uppercase">Authentic Indian Textiles</span>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
          {craftRegions.map((region) => (
            <button
              key={region.name}
              onClick={() => setSelectedCraftRegion(region.name)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 border ${
                selectedCraftRegion === region.name 
                  ? 'bg-amber-400 text-stone-900 border-amber-300 shadow' 
                  : 'bg-[#2A2725] text-stone-300 hover:bg-[#383431] border-stone-800'
              }`}
            >
              <span className="text-base">{region.icon}</span>
              <div>
                <span className="block leading-none text-left">{region.name}</span>
                {region.craft && <span className="text-[9px] opacity-75 font-normal block">{region.craft}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Chips Toolbar */}
      <div className="bg-white p-5 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider mr-2 shrink-0">Category:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
                selectedCategory === cat 
                  ? 'bg-[#1A1817] text-[#FAF7F2] shadow-sm' 
                  : 'bg-[#FAF7F2] text-stone-700 hover:bg-[#F2ECE1] border border-[#E6DEC9]'
              }`}
            >
              {categoryLabels[cat] || cat}
            </button>
          ))}
        </div>

        {/* Secondary Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-3 border-t border-stone-100 text-xs font-bold">
          <div>
            <label className="block text-[10px] text-stone-400 uppercase mb-1">SIZE</label>
            <select 
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#E6DEC9] rounded-xl p-2 text-stone-800"
            >
              {sizes.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-stone-400 uppercase mb-1">OCCASION</label>
            <select 
              value={selectedOccasion}
              onChange={(e) => setSelectedOccasion(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#E6DEC9] rounded-xl p-2 text-stone-800"
            >
              {occasions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-stone-400 uppercase mb-1">BOUTIQUE</label>
            <select 
              value={selectedBoutiqueId}
              onChange={(e) => setSelectedBoutiqueId(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#E6DEC9] rounded-xl p-2 text-stone-800"
            >
              <option value="All">All Boutiques</option>
              {boutiques.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-stone-400 uppercase mb-1">
              MAX PRICE: ₹{maxPrice.toLocaleString()}
            </label>
            <input 
              type="range" 
              min="1000" 
              max="20000" 
              step="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#A93226]"
            />
          </div>

          <div className="flex items-center gap-2 pt-4">
            <input 
              type="checkbox" 
              id="readyToday"
              checked={onlyReadyToday}
              onChange={(e) => setOnlyReadyToday(e.target.checked)}
              className="accent-[#A93226]"
            />
            <label htmlFor="readyToday" className="text-stone-800 cursor-pointer">Ready Today</label>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="nearby"
                checked={onlyNearby}
                onChange={(e) => setOnlyNearby(e.target.checked)}
                className="accent-[#A93226]"
              />
              <label htmlFor="nearby" className="text-stone-800 cursor-pointer">Nearby Only</label>
            </div>

            <button 
              onClick={resetFilters}
              className="text-stone-500 hover:text-[#A93226] underline text-[11px]"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Results Counter */}
      <div className="flex justify-between items-center text-xs text-stone-600 px-1 font-semibold">
        <span>Showing <strong>{filteredProducts.length}</strong> styles matching your craft criteria</span>
        <button 
          onClick={onOpenMixMatch}
          className="text-amber-800 hover:text-amber-900 font-bold flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-full shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Launch AI Mix & Match Canvas</span>
        </button>
      </div>

      {/* Grid of Product Cards */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6DEC9] p-12 text-center space-y-4 shadow-sm">
          <Filter className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-editorial text-xl font-bold text-stone-800">No styles match your filter</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Try adjusting your price slider, clearing craft regions, or searching with simpler keywords.
          </p>
          <button 
            onClick={resetFilters}
            className="px-6 py-2.5 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-full hover:bg-stone-800 transition-colors shadow"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
          {filteredProducts.map((prod) => {
            const totalStock = prod.variants.reduce((sum, v) => sum + v.quantity, 0);
            const isOutOfStock = totalStock === 0;
            const isLiked = Boolean(likedProductIds[prod.id]);

            return (
              <div 
                key={prod.id}
                onClick={() => onSelectProduct(prod)}
                className="group bg-white rounded-2xl overflow-hidden border border-[#E6DEC9] hover:border-[#C5A880] shadow-sm hover:shadow-fashion transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="relative h-64 overflow-hidden bg-stone-100">
                  <img 
                    src={prod.images.front} 
                    alt={prod.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Section 11: Badges */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    {isOutOfStock ? (
                      <span className="bg-stone-900 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                        Out of Stock
                      </span>
                    ) : prod.readyToWear ? (
                      <span className="bg-emerald-800 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                        READY TODAY
                      </span>
                    ) : null}

                    {prod.supportsCustomStitch && (
                      <span className="bg-[#1A1817]/90 text-amber-300 text-[9px] font-semibold px-2 py-0.5 rounded backdrop-blur-md uppercase">
                        CUSTOM STITCH
                      </span>
                    )}
                  </div>

                  {/* Heart Wishlist Micro-Interaction */}
                  <button 
                    onClick={(e) => toggleHeart(e, prod.id)}
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-white text-stone-700 hover:text-rose-600 transition-colors shadow"
                  >
                    <Heart className={`w-4 h-4 transition-transform ${isLiked ? 'fill-rose-600 text-rose-600 animate-heart-beat' : 'text-stone-700'}`} />
                  </button>

                  {/* Hover Quick Action overlay */}
                  <div className="absolute bottom-3 inset-x-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onSelectProduct(prod); }}
                      className="flex-1 py-1.5 bg-[#1A1817]/90 hover:bg-[#1A1817] text-white text-[10px] font-bold rounded-xl backdrop-blur-md flex items-center justify-center gap-1 shadow"
                    >
                      <Eye className="w-3 h-3" /> Quick View
                    </button>
                    {prod.supportsMixMatch && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onOpenMixMatch(); }}
                        className="flex-1 py-1.5 bg-amber-600/90 hover:bg-amber-600 text-white text-[10px] font-bold rounded-xl backdrop-blur-md flex items-center justify-center gap-1 shadow"
                      >
                        <Sparkles className="w-3 h-3 text-amber-200" /> Try AI
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                      {prod.boutiqueName}
                    </span>
                    <h3 className="text-xs font-bold text-stone-900 line-clamp-1 group-hover:text-[#A93226] transition-colors">
                      {prod.name}
                    </h3>
                    <p className="text-[10px] text-stone-600 truncate mt-1" title={`${prod.craft} · ${prod.fabric}`}>
                      {prod.craft} · {prod.fabric}
                    </p>
                    <p className="text-[10px] text-stone-500 truncate" title={`${prod.location} · ${prod.deliveryEstimate}`}>
                      {prod.location} · {prod.deliveryEstimate}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-stone-900">₹{prod.price.toLocaleString()}</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      ★ {prod.rating}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
