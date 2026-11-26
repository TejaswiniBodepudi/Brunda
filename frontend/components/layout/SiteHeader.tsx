'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Heart,
  LayoutDashboard,
  LogIn,
  MapPin,
  Menu,
  Ruler,
  Scissors,
  ShoppingBag,
  UserPlus,
  X,
  HelpCircle,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth/AuthContext';
import { useCart } from '@/lib/cart/CartContext';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export function SiteHeader() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const { totalItems, wishlistIds, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/tailors', label: t.nav.tailors },
    { href: '/boutique', label: t.nav.boutique },
    { href: '/studios', label: t.nav.studios },
    { href: '/fabrics', label: t.nav.fabrics },
    { href: '/how-it-works', label: t.nav.howItWorks },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-hidden border-b border-tejstitch-beige bg-[#FAF5EC]/95 backdrop-blur">
      {/* Top Launch Strip */}
      <div className="bg-tejstitch-wine text-tejstitch-cream text-xs py-1.5 px-3 sm:px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-medium min-w-0 truncate">
            <MapPin className="w-3.5 h-3.5 text-tejstitch-goldLight shrink-0" />
            <span className="truncate">{t.brand.launchCity}</span>
          </span>
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <Link href="/about" className="underline hover:text-tejstitch-goldLight">
              {t.nav.about}
            </Link>
            <Link href="/partners" className="underline hover:text-tejstitch-goldLight">
              {t.nav.partners}
            </Link>
            <Link href="/faq" className="underline hover:text-tejstitch-goldLight">
              {t.nav.faq}
            </Link>
          </div>
        </div>
      </div>
      <div className="zari-rule" />

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        <Link href="/" className="flex items-center gap-2 shrink-0 min-w-0">
          <span className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-tejstitch-wine text-white shrink-0">
            <Scissors className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0">
            <span className="font-editorial text-base sm:text-xl xl:text-2xl font-bold tracking-tight text-tejstitch-wine block leading-none">
              {t.brand.name}
            </span>
            <span className="hidden 2xl:block text-[11px] text-stone-600 mt-0.5">{t.common.cityRegionTag}</span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-3 2xl:gap-5">
          {navLinks.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'text-xs 2xl:text-sm font-semibold py-2 px-0.5 transition-colors border-b-2 whitespace-nowrap shrink-0',
                  active
                    ? 'text-tejstitch-wine border-tejstitch-wine'
                    : 'text-tejstitch-charcoal border-transparent hover:text-tejstitch-burgundy'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LanguageToggle />

          <Link
            href="/boutique?wishlist=1"
            aria-label={`${t.nav.wishlist} (${wishlistIds.length})`}
            className="hidden sm:inline-flex relative items-center justify-center h-10 w-10 rounded-full border border-tejstitch-beige bg-tejstitch-cream text-tejstitch-wine hover:bg-tejstitch-beige/60 transition-colors"
          >
            <Heart className="w-4 h-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-tejstitch-burgundy text-white text-[10px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`${t.nav.bag} (${totalItems})`}
            className="relative inline-flex items-center justify-center h-10 px-2.5 2xl:px-3 gap-1.5 rounded-full border border-tejstitch-beige bg-tejstitch-cream text-tejstitch-wine font-semibold text-sm hover:bg-tejstitch-beige/60 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline whitespace-nowrap">{t.nav.bag}</span>
            {totalItems > 0 && (
              <span className="h-5 min-w-[20px] px-1 rounded-full bg-tejstitch-wine text-white text-[11px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Link href="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="w-4 h-4" />
                    {t.nav.dashboard}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => logout()}>
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    <LogIn className="w-4 h-4" />
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    <UserPlus className="w-4 h-4" />
                    {t.nav.register}
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl border border-tejstitch-beige bg-white text-tejstitch-wine"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-tejstitch-beige bg-tejstitch-cream px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Link href="/tailors" onClick={() => setMobileOpen(false)}>
              <Button variant="primary" className="w-full text-sm justify-start">
                <Scissors className="w-4 h-4 shrink-0" />
                {t.quickActions.stitchDress}
              </Button>
            </Link>
            <Link href="/boutique" onClick={() => setMobileOpen(false)}>
              <Button variant="secondary" className="w-full text-sm justify-start">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                {t.quickActions.shopBoutique}
              </Button>
            </Link>
            <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full text-sm justify-start">
                <Ruler className="w-4 h-4 shrink-0" />
                {t.quickActions.myMeasurements}
              </Button>
            </Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full text-sm justify-start">
                <HelpCircle className="w-4 h-4 shrink-0" />
                {t.quickActions.needHelp}
              </Button>
            </Link>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] flex items-center px-3 rounded-xl font-semibold text-tejstitch-charcoal hover:bg-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex gap-2 pt-2 border-t border-tejstitch-beige">
            {user ? (
              <>
                <Link href="/dashboard" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">{t.nav.dashboard}</Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                >
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">{t.nav.register}</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
