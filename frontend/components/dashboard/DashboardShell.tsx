'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, Menu, Scissors, X, Home } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { useI18n } from '@/lib/i18n';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export interface DashboardNavItem {
  key: string;
  label: string;
  subLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

export function DashboardShell({
  title,
  subtitle,
  navItems,
  activeTab,
  onSelectTab,
  unreadNotifications = 0,
  children,
}: {
  title: string;
  subtitle: string;
  navItems: DashboardNavItem[];
  activeTab: string;
  onSelectTab: (tab: string) => void;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-tejstitch-cream text-tejstitch-charcoal flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-tejstitch-wine text-white border-r border-tejstitch-burgundy">
        <div className="p-6 border-b border-white/15">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-10 w-10 rounded-xl bg-white text-tejstitch-wine flex items-center justify-center">
              <Scissors className="w-5 h-5" />
            </span>
            <div>
              <span className="font-editorial text-xl font-bold tracking-tight block leading-none">TEJSTITCH</span>
              <span className="text-[11px] text-tejstitch-rose block mt-1">{title}</span>
            </div>
          </Link>
        </div>

        <nav aria-label="Dashboard Navigation" className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={cn(
                  'w-full min-h-[48px] px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors',
                  active ? 'bg-white text-tejstitch-wine font-bold shadow-sm' : 'text-tejstitch-cream hover:bg-white/10'
                )}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-sm truncate">{item.label}</span>
                    {item.subLabel && (
                      <span className={cn('block text-[11px]', active ? 'text-tejstitch-burgundy' : 'text-tejstitch-rose')}>
                        {item.subLabel}
                      </span>
                    )}
                  </span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-xs font-bold',
                      active ? 'bg-tejstitch-wine text-white' : 'bg-white/20 text-white'
                    )}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/15 space-y-2">
          <Link
            href="/"
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2 text-sm text-tejstitch-cream hover:bg-white/10"
          >
            <Home className="w-4 h-4" />
            <span>{t.nav.home}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2 text-sm text-tejstitch-rose hover:bg-white/10"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.dashboards.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0 pb-20 lg:pb-8">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-tejstitch-beige px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              aria-label="Toggle dashboard menu"
              className="lg:hidden h-10 w-10 rounded-xl border border-tejstitch-beige flex items-center justify-center text-tejstitch-wine shrink-0"
            >
              {mobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="font-editorial text-lg sm:text-xl font-bold text-tejstitch-wine truncate">{title}</h1>
              <p className="text-xs text-stone-600 truncate">
                {user?.full_name} • {user?.city} • {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              aria-label="Open notifications"
              className="relative h-10 w-10 rounded-full border border-tejstitch-beige bg-tejstitch-cream text-tejstitch-wine flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-tejstitch-wine text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </button>
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              {t.dashboards.signOut}
            </Button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileDrawerOpen && (
          <div className="lg:hidden bg-white border-b border-tejstitch-beige p-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.key);
                    setMobileDrawerOpen(false);
                  }}
                  className={cn(
                    'w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold',
                    active ? 'bg-tejstitch-wine text-white' : 'text-tejstitch-charcoal hover:bg-tejstitch-cream'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-tejstitch-rose text-tejstitch-wine text-xs font-bold">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="pt-2 border-t border-tejstitch-beige flex gap-2">
              <Link href="/" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  {t.nav.home}
                </Button>
              </Link>
              <Button variant="secondary" size="sm" className="flex-1" onClick={handleLogout}>
                {t.dashboards.signOut}
              </Button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (First 4 primary items) */}
      <nav
        aria-label="Mobile quick tabs"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-tejstitch-beige grid grid-cols-4 px-1 py-1.5"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={cn(
                'flex flex-col items-center justify-center py-1 px-1 rounded-lg text-[11px] font-semibold',
                active ? 'text-tejstitch-wine bg-tejstitch-cream' : 'text-stone-600'
              )}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
