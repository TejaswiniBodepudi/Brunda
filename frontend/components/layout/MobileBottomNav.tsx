'use client';

import React, { useState } from 'react';
import { Home, Compass, PlusCircle, Package, User, Sparkles, Scissors, Shield } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, setActiveTab }) => {
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);

  return (
    <>
      {/* Create Quick Action Drawer */}
      {isCreateMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center animate-fade-in">
          <div className="bg-[#FAF7F2] w-full p-6 rounded-t-3xl border-t-2 border-amber-500 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[#E6DEC9] pb-3">
              <h3 className="font-editorial text-lg font-bold text-stone-900">Create & Personalize</h3>
              <button onClick={() => setIsCreateMenuOpen(false)} className="text-stone-500 font-bold text-xs">Close</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <button
                onClick={() => { setActiveTab('mix_match'); setIsCreateMenuOpen(false); }}
                className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-900 flex flex-col items-center gap-2 text-center"
              >
                <Sparkles className="w-6 h-6 text-amber-600" />
                <span>AI Mix & Match Canvas</span>
              </button>

              <button
                onClick={() => { setActiveTab('custom_stitch'); setIsCreateMenuOpen(false); }}
                className="p-4 bg-rose-50 border border-rose-300 rounded-2xl text-[#A93226] flex flex-col items-center gap-2 text-center"
              >
                <Scissors className="w-6 h-6 text-[#A93226]" />
                <span>Custom Stitch Studio</span>
              </button>
            </div>

            <button
              onClick={() => { setActiveTab('profile'); setIsCreateMenuOpen(false); }}
              className="w-full py-3 bg-[#1A1817] text-[#FAF7F2] rounded-xl text-xs font-bold flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4 text-emerald-400" />
              Manage Fit Profiles
            </button>
          </div>
        </div>
      )}

      {/* Main Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E6DEC9] px-2 py-1 flex justify-around items-center">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center py-1 px-2.5 rounded-lg transition-colors ${
            activeTab === 'home' ? 'text-[#A93226] font-bold' : 'text-stone-500'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('discover')}
          className={`flex flex-col items-center py-1 px-2.5 rounded-lg transition-colors ${
            activeTab === 'discover' ? 'text-[#A93226] font-bold' : 'text-stone-500'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Shop</span>
        </button>

        {/* Central Create Button */}
        <button
          onClick={() => setIsCreateMenuOpen(true)}
          className="flex flex-col items-center -mt-4 bg-gradient-to-r from-[#A93226] to-amber-600 text-white p-2.5 rounded-full shadow-lg border-2 border-white"
          title="Create Look or Stitch"
        >
          <PlusCircle className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex flex-col items-center py-1 px-2.5 rounded-lg transition-colors ${
            activeTab === 'orders' ? 'text-[#A93226] font-bold' : 'text-stone-500'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Orders</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center py-1 px-2.5 rounded-lg transition-colors ${
            activeTab === 'profile' ? 'text-[#A93226] font-bold' : 'text-stone-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Profile</span>
        </button>
      </div>
    </>
  );
};
