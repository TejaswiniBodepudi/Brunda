'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Sparkles, Scissors, MapPin, Search, User as UserIcon, 
  Store, Truck, ShieldCheck, ChevronDown, Menu, X, Heart, Compass, LogIn
} from 'lucide-react';
import { store } from '@/lib/store';
import { UserRole } from '@/lib/types';

interface HeaderProps {
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onSearch?: (query: string) => void;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  onOpenCart,
  onOpenLogin, 
  onSearch,
  activeTab = 'home',
  setActiveTab
}) => {
  const [role, setRole] = useState<UserRole>('customer');
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const updateState = () => {
      setRole(store.getRole());
      const items = store.getCart();
      const count = items.reduce((acc, curr) => acc + (curr.quantity || 1), 0);
      setCartCount(count);
    };

    updateState();
    return store.subscribe(updateState);
  }, []);

  const handleRoleChange = (newRole: UserRole) => {
    store.setRole(newRole);
    setIsRoleMenuOpen(false);
    if (setActiveTab) {
      if (newRole === 'boutique') setActiveTab('boutique_dash');
      else if (newRole === 'tailor') setActiveTab('tailor_dash');
      else if (newRole === 'delivery_agent') setActiveTab('delivery_dash');
      else if (newRole === 'admin') setActiveTab('admin_dash');
      else setActiveTab('home');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch && searchQuery.trim()) {
      onSearch(searchQuery);
    }
  };

  const roleLabels: Record<UserRole, { label: string; icon: any; bg: string }> = {
    customer: { label: 'Customer View', icon: UserIcon, bg: 'bg-stone-100 text-stone-800' },
    boutique: { label: 'Boutique Storefront', icon: Store, bg: 'bg-amber-100 text-amber-900' },
    tailor: { label: 'Master Tailor Studio', icon: Scissors, bg: 'bg-[#A93226] text-white' },
    delivery_agent: { label: 'Delivery Partner PWA', icon: Truck, bg: 'bg-emerald-100 text-emerald-900' },
    admin: { label: 'Platform Admin', icon: ShieldCheck, bg: 'bg-purple-100 text-purple-900' }
  };

  const ActiveRoleIcon = roleLabels[role].icon;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DEC9] transition-all">
      {/* Top Banner Announcement / Positioning Bar */}
      <div className="bg-[#1A1817] text-[#FAF7F2] text-xs py-1.5 px-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span className="font-mono text-[11px] tracking-wide text-amber-200 uppercase font-bold">
            Digital Couture • Local Boutiques • Custom Stitching • Doorstep Delivery
          </span>
        </div>

        {/* Ecosystem Role Switcher Dropdown */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenLogin}
            className="flex items-center gap-1 text-[11px] font-bold text-stone-300 hover:text-amber-300 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-amber-400" />
            <span>Login / Switch Role</span>
          </button>

          <div className="relative">
            <button 
              onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#2A2725] hover:bg-[#383431] text-amber-300 transition-colors border border-amber-500/30"
            >
              <ActiveRoleIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Active Role: <strong>{roleLabels[role].label}</strong></span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>

            {isRoleMenuOpen && (
              <div className="absolute right-0 mt-1 w-60 bg-[#1A1817] border border-stone-800 rounded-2xl shadow-2xl z-50 py-1.5 text-xs">
                <div className="px-3.5 py-1.5 text-[10px] uppercase font-bold text-stone-400 tracking-wider border-b border-stone-800">
                  Switch Active Role
                </div>
                {(Object.keys(roleLabels) as UserRole[]).map((rKey) => {
                  const item = roleLabels[rKey];
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={rKey}
                      onClick={() => handleRoleChange(rKey)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-[#2A2725] transition-colors ${
                        role === rKey ? 'text-amber-400 font-bold bg-[#252220]' : 'text-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <ItemIcon className="w-4 h-4 text-amber-400" />
                        <span>{item.label}</span>
                      </div>
                      {role === rKey && <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold">Active</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-8">
          <button 
            onClick={() => setActiveTab && setActiveTab('home')}
            className="text-left group focus:outline-none"
          >
            <div className="flex items-center gap-2">
              <span className="font-editorial text-2xl font-bold tracking-tight text-[#1A1817] group-hover:text-[#A93226] transition-colors">
                TEJSTITCH
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[9px] font-mono font-bold tracking-widest text-[#A93226] border border-[#A93226]/30 rounded-full bg-rose-50">
                COUTURE AI
              </span>
            </div>
            <p className="text-[10px] text-stone-500 font-medium tracking-wide hidden md:block">
              YOU DREAM IT, WE STITCH IT
            </p>
          </button>

          {/* SECTION 21: ROLE-SPECIFIC NAVIGATION */}
          {role === 'customer' && (
            <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-stone-700 uppercase tracking-wide">
              <button 
                onClick={() => setActiveTab && setActiveTab('home')}
                className={`hover:text-[#A93226] transition-colors ${activeTab === 'home' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                Home
              </button>
              <button 
                onClick={() => setActiveTab && setActiveTab('discover')}
                className={`hover:text-[#A93226] transition-colors ${activeTab === 'discover' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                Discover
              </button>
              <button 
                onClick={() => setActiveTab && setActiveTab('mix_match')}
                className={`flex items-center gap-1 hover:text-[#A93226] transition-colors ${activeTab === 'mix_match' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Mix & Match</span>
              </button>
              <button 
                onClick={() => setActiveTab && setActiveTab('custom_stitch')}
                className={`flex items-center gap-1 hover:text-[#A93226] transition-colors ${activeTab === 'custom_stitch' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                <Scissors className="w-3.5 h-3.5 text-[#A93226]" />
                <span>Custom Stitch</span>
              </button>
              <button 
                onClick={() => setActiveTab && setActiveTab('orders')}
                className={`hover:text-[#A93226] transition-colors ${activeTab === 'orders' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                Orders
              </button>
              <button 
                onClick={() => setActiveTab && setActiveTab('profile')}
                className={`hover:text-[#A93226] transition-colors ${activeTab === 'profile' ? 'text-[#A93226] border-b-2 border-[#A93226] pb-1' : ''}`}
              >
                Profile
              </button>
            </nav>
          )}

          {role === 'tailor' && (
            <div className="hidden md:flex items-center gap-2 text-xs font-bold bg-amber-50 text-amber-900 px-3.5 py-1.5 rounded-full border border-amber-300">
              <Scissors className="w-4 h-4 text-amber-600" />
              <span>TEJSTITCH TAILOR STUDIO WORKSPACE ACTIVE</span>
            </div>
          )}

          {role === 'admin' && (
            <div className="hidden md:flex items-center gap-2 text-xs font-bold bg-purple-50 text-purple-900 px-3.5 py-1.5 rounded-full border border-purple-300">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>TEJSTITCH ADMIN CONSOLE ACTIVE</span>
            </div>
          )}
        </div>

        {/* Center Smart Search Input */}
        {role === 'customer' && (
          <form onSubmit={handleSearchSubmit} className="hidden lg:flex flex-1 max-w-xs relative">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dresses, kurtis, blouses..."
              className="w-full bg-[#F2ECE1] text-stone-900 text-xs rounded-full pl-9 pr-4 py-2 border border-[#E6DEC9] focus:outline-none focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] transition-all"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          </form>
        )}

        {/* Right Action Controls */}
        <div className="flex items-center gap-3">
          {/* Location Badge */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-700 bg-[#F2ECE1] px-3 py-1 rounded-full border border-[#E6DEC9]">
            <MapPin className="w-3.5 h-3.5 text-[#A93226]" />
            <span className="font-bold text-[11px]">Jubilee Hills, HYD</span>
          </div>

          {/* Profile Button */}
          <button 
            onClick={() => setActiveTab && setActiveTab('profile')}
            className="p-2 text-stone-700 hover:text-[#A93226] hover:bg-[#F2ECE1] rounded-full transition-colors relative"
            title="My Fit Profile"
          >
            <UserIcon className="w-5 h-5" />
          </button>

          {/* Cart Icon */}
          <button 
            onClick={onOpenCart}
            className="p-2 text-stone-700 hover:text-[#A93226] hover:bg-[#F2ECE1] rounded-full transition-colors relative"
            title="Shopping Bag"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-[#A93226] text-white text-[10px] font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center shadow-md animate-pulse">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          {role === 'customer' && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden p-2 text-stone-700 hover:bg-[#F2ECE1] rounded-lg"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}
        </div>
      </div>

      {isMobileMenuOpen && role === 'customer' && (
        <nav aria-label="Mobile navigation" className="md:hidden border-t border-[#E6DEC9] bg-[#FAF7F2] px-4 py-3 grid grid-cols-2 gap-2">
          {[
            { label: 'Home', tab: 'home' },
            { label: 'Discover Fashion', tab: 'discover' },
            { label: 'AI Mix & Match', tab: 'mix_match' },
            { label: 'Custom Stitch', tab: 'custom_stitch' },
            { label: 'My Orders', tab: 'orders' },
            { label: 'Fit Profile', tab: 'profile' }
          ].map(({ label, tab }) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab?.(tab);
                setIsMobileMenuOpen(false);
              }}
              aria-current={activeTab === tab ? 'page' : undefined}
              className={`min-h-11 rounded-xl px-3 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A93226] ${
                activeTab === tab ? 'bg-[#A93226] text-white' : 'bg-white text-stone-800 hover:bg-[#F2ECE1]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
