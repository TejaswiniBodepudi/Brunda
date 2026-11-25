'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Scissors, Sparkles, Heart, Clock, 
  ChevronRight, MapPin, User, CheckCircle2, AlertTriangle, 
  RotateCcw, Calendar, ShieldCheck, ArrowRight, Eye, Star,
  Compass, RefreshCw, Layers
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order, SavedOutfit, FitProfile, Boutique, Product } from '@/lib/types';
import { OrderTrackingTimeline } from './OrderTrackingTimeline';

interface CustomerDashboardProps {
  onNavigate: (tab: string) => void;
  onOpenAlteration: (order: Order) => void;
  onSelectProduct?: (product: Product) => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  onNavigate,
  onOpenAlteration,
  onSelectProduct
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [fitProfiles, setFitProfiles] = useState<FitProfile[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'orders' | 'outfits' | 'fit' | 'boutiques'>('overview');

  useEffect(() => {
    const update = () => {
      setOrders([...store.getOrders()]);
      setFitProfiles([...store.getFitProfiles()]);
      setSavedOutfits([...store.getSavedOutfits()]);
      setBoutiques([...store.getBoutiques()]);
      setProducts([...store.getProducts()]);
    };
    update();
    return store.subscribe(update);
  }, []);

  const activeOrders = orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled');
  const pastOrders = orders.filter(o => o.status === 'delivered');
  const defaultProfile = fitProfiles[0];
  const currentUser = store.getCurrentUser();

  // Determine greeting based on current time
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const activeOrder = activeOrders[0] || orders[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Header Banner */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-amber-900/30">
        <div className="flex items-center gap-4">
          <img 
            src={currentUser.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"} 
            alt={currentUser.name} 
            className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400"
          />
          <div>
            <span className="text-[10px] font-mono text-amber-300 uppercase tracking-widest font-bold">
              CUSTOMER PORTAL
            </span>
            <h1 className="font-editorial text-3xl font-bold text-white mt-0.5">
              {greeting}, {currentUser.name}
            </h1>
            <p className="text-xs text-stone-300 flex items-center gap-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#A93226]" /> {currentUser.address || 'Jubilee Hills, Hyderabad'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('custom_stitch')}
            className="px-5 py-2.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5"
          >
            <Scissors className="w-4 h-4 text-amber-300" /> Start Custom Stitch
          </button>
          <button
            onClick={() => onNavigate('mix_match')}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-amber-200" /> Mix & Match AI
          </button>
        </div>
      </div>

      {/* SECTION 3: MAIN DASHBOARD CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-bold">
        {/* Active Order Card */}
        <div 
          onClick={() => setActiveSubTab('orders')}
          className="bg-white p-5 rounded-3xl border border-[#E6DEC9] hover:border-[#A93226] transition-all cursor-pointer space-y-1 shadow-sm"
        >
          <span className="text-stone-400 font-mono text-[10px] uppercase block">ACTIVE ORDER</span>
          <div className="text-2xl font-bold text-[#A93226]">{activeOrders.length}</div>
          <span className="text-stone-600 font-medium text-[11px] block truncate">
            {activeOrder ? `#${activeOrder.orderNumber}` : 'No active orders'}
          </span>
        </div>

        {/* Next Delivery Card */}
        <div 
          onClick={() => setActiveSubTab('orders')}
          className="bg-white p-5 rounded-3xl border border-[#E6DEC9] hover:border-[#A93226] transition-all cursor-pointer space-y-1 shadow-sm"
        >
          <span className="text-stone-400 font-mono text-[10px] uppercase block">NEXT DELIVERY</span>
          <div className="text-xl font-bold text-stone-900 font-mono">
            {activeOrder ? activeOrder.estimatedDeliveryDate : 'Scheduled'}
          </div>
          <span className="text-stone-600 font-medium text-[11px] block">
            {activeOrder ? activeOrder.status.replace(/_/g, ' ') : 'Ready for shopping'}
          </span>
        </div>

        {/* Saved Looks Card */}
        <div 
          onClick={() => setActiveSubTab('outfits')}
          className="bg-white p-5 rounded-3xl border border-[#E6DEC9] hover:border-[#A93226] transition-all cursor-pointer space-y-1 shadow-sm"
        >
          <span className="text-stone-400 font-mono text-[10px] uppercase block">SAVED LOOKS</span>
          <div className="text-2xl font-bold text-stone-900">{savedOutfits.length}</div>
          <span className="text-stone-600 font-medium text-[11px] block">Mix & Match Canvas</span>
        </div>

        {/* Fit Profile Card */}
        <div 
          onClick={() => setActiveSubTab('fit')}
          className="bg-white p-5 rounded-3xl border border-[#E6DEC9] hover:border-[#A93226] transition-all cursor-pointer space-y-1 shadow-sm"
        >
          <span className="text-stone-400 font-mono text-[10px] uppercase block">FIT PROFILE</span>
          <div className="text-2xl font-bold text-emerald-700">{fitProfiles.length}</div>
          <span className="text-stone-600 font-medium text-[11px] block truncate">
            {defaultProfile?.profileName || 'Default Saree Blouse'}
          </span>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-[#E6DEC9] text-xs font-bold gap-6">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`pb-3 transition-colors ${activeSubTab === 'overview' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500 hover:text-stone-800'}`}
        >
          DASHBOARD OVERVIEW
        </button>
        <button
          onClick={() => setActiveSubTab('orders')}
          className={`pb-3 transition-colors ${activeSubTab === 'orders' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500 hover:text-stone-800'}`}
        >
          MY ORDERS & STATUS ({orders.length})
        </button>
        <button
          onClick={() => setActiveSubTab('fit')}
          className={`pb-3 transition-colors ${activeSubTab === 'fit' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500 hover:text-stone-800'}`}
        >
          MY FIT PROFILES ({fitProfiles.length})
        </button>
        <button
          onClick={() => setActiveSubTab('outfits')}
          className={`pb-3 transition-colors ${activeSubTab === 'outfits' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500 hover:text-stone-800'}`}
        >
          SAVED LOOKS ({savedOutfits.length})
        </button>
      </div>

      {/* OVERVIEW SUB-VIEW: SECTION 3 SECTIONS */}
      {activeSubTab === 'overview' && (
        <div className="space-y-8">
          {/* Active Order Highlight & Live Status */}
          {activeOrder && (
            <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase">ACTIVE STITCHING ORDER</span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900">Order #{activeOrder.orderNumber}</h3>
                </div>
                <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-3 py-1 rounded-full uppercase">
                  {activeOrder.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Status Banner */}
              <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <span className="text-stone-500 font-semibold block">Current Garment Progress:</span>
                  <strong className="text-stone-900 font-bold block text-sm">
                    {activeOrder.status === 'placed' && 'Order Placed • Tailor Confirmation Pending'}
                    {activeOrder.status === 'in_stitching' && 'Pattern Cutting & Custom Stitching in Progress'}
                    {activeOrder.status === 'quality_check' && 'Passed Quality Check • Ready for Delivery Agent'}
                    {activeOrder.status === 'out_for_delivery' && 'Out for Delivery with Agent Vikram Singh'}
                    {activeOrder.status === 'delivered' && 'Delivered to your Jubilee Hills doorstep'}
                  </strong>
                </div>

                <button
                  onClick={() => setActiveSubTab('orders')}
                  className="px-4 py-2 bg-[#1A1817] text-white font-bold rounded-xl text-xs shadow hover:bg-stone-800 transition-colors"
                >
                  View Full Tracking Timeline
                </button>
              </div>
            </div>
          )}

          {/* Section: Recommended For You */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase">PERSONALIZED CURATION</span>
                <h3 className="font-editorial text-xl font-bold text-stone-900">Recommended For You</h3>
              </div>
              <button onClick={() => onNavigate('discover')} className="text-xs font-bold text-[#A93226] hover:underline flex items-center gap-1">
                Explore All Collections <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {products.slice(0, 4).map(prod => (
                <div 
                  key={prod.id}
                  onClick={() => onSelectProduct && onSelectProduct(prod)}
                  className="bg-white rounded-2xl border border-[#E6DEC9] hover:border-[#C5A880] p-3 space-y-2 cursor-pointer shadow-sm hover:shadow-fashion transition-all"
                >
                  <img src={prod.images.front} alt={prod.name} className="w-full h-44 object-cover rounded-xl" />
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase">{prod.boutiqueName}</span>
                    <h4 className="text-xs font-bold text-stone-900 truncate">{prod.name}</h4>
                    <span className="text-xs font-bold text-[#A93226]">₹{prod.price.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Nearby Boutique Collections */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase">HYDERABAD LOCAL MARKETPLACE</span>
                <h3 className="font-editorial text-xl font-bold text-stone-900">Nearby Boutique Storefronts</h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {boutiques.map(b => (
                <div key={b.id} className="bg-white p-5 rounded-3xl border border-[#E6DEC9] flex items-center gap-4 shadow-sm hover:shadow-fashion transition-all">
                  <img src={b.logo} alt={b.name} className="w-16 h-16 rounded-2xl object-cover border" />
                  <div className="space-y-1 text-xs flex-1">
                    <h4 className="font-editorial text-base font-bold text-stone-900">{b.name}</h4>
                    <p className="text-stone-500 flex items-center gap-1"><MapPin className="w-3 h-3 text-[#A93226]" /> {b.location}</p>
                    <span className="text-amber-700 font-bold block">★ {b.rating} ({b.reviewsCount} reviews)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW: ORDERS & TRACKING */}
      {activeSubTab === 'orders' && (
        <div className="space-y-6">
          {orders.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-[#E6DEC9] text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#FAF7F2] flex items-center justify-center mx-auto border border-[#E6DEC9]">
                <Scissors className="w-8 h-8 text-[#A93226]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-stone-900">Your Next Custom Look Starts Here</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Discover ready-to-wear handlooms or create a bespoke custom stitched garment.
              </p>
              <button 
                onClick={() => onNavigate('discover')}
                className="px-6 py-2.5 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-xl shadow hover:bg-stone-800 transition-colors"
              >
                Start Discovering
              </button>
            </div>
          ) : (
            orders.map(ord => (
              <OrderTrackingTimeline 
                key={ord.id} 
                order={ord} 
                onOpenAlterationFlow={onOpenAlteration}
              />
            ))
          )}
        </div>
      )}

      {/* SUB-VIEW: FIT PROFILES */}
      {activeSubTab === 'fit' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {fitProfiles.map(fp => (
            <div key={fp.id} className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#A93226] uppercase">PRIMARY FIT PROFILE</span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900">{fp.profileName}</h3>
                </div>
                {fp.isDefault && (
                  <span className="bg-emerald-100 text-emerald-900 text-[10px] font-bold px-2.5 py-1 rounded-full">
                    Default
                  </span>
                )}
              </div>

              <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] text-xs space-y-2 font-mono">
                <div className="grid grid-cols-2 gap-2 text-stone-900">
                  <div>Bust: 34.5 in</div>
                  <div>Waist: 28.0 in</div>
                  <div>Shoulder: 14.5 in</div>
                  <div>Armhole: 15.0 in</div>
                  <div>Sleeve: 10.0 in</div>
                  <div>Garment Length: 14.0 in</div>
                </div>
                <p className="text-[11px] font-sans text-stone-500 pt-2 border-t border-stone-200">
                  Notes: {fp.notes || 'Prefers deep back neck with tight armhole fit.'}
                </p>
              </div>

              <button
                onClick={() => onNavigate('profile')}
                className="w-full py-2.5 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-xl shadow"
              >
                EDIT MEASUREMENTS OR RE-SCAN QR
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUB-VIEW: SAVED OUTFITS */}
      {activeSubTab === 'outfits' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {savedOutfits.map(so => (
            <div key={so.id} className="bg-white rounded-3xl border border-[#E6DEC9] p-4 space-y-3 shadow-sm">
              <img src={so.previewImageUrl} alt={so.title} className="w-full h-48 object-cover rounded-2xl" />
              <div>
                <h4 className="font-editorial text-base font-bold text-stone-900">{so.title}</h4>
                <p className="text-xs font-bold text-[#A93226]">Total Ensemble Price: ₹{so.totalPrice.toLocaleString()}</p>
              </div>
              <button 
                onClick={() => onNavigate('mix_match')}
                className="w-full py-2 bg-[#1A1817] text-white text-xs font-bold rounded-xl shadow"
              >
                Open in AI Mix & Match Canvas
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
