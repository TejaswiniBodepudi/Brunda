import type { Metadata, Viewport } from 'next';
import './globals.css';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/lib/auth/AuthContext';
import { CartProvider } from '@/lib/cart/CartContext';
import { NetworkBanner } from '@/components/ui/NetworkBanner';

export const metadata: Metadata = {
  title: 'TEJSTITCH — Trusted Tailoring & Indian Fashion Marketplace',
  description:
    'Empowering women tailors and SHGs in Guntur and across India. Book trusted stitching, boutiques, and doorstep delivery.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#641E36',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-tejstitch-cream text-tejstitch-charcoal font-sans antialiased">
        <I18nProvider>
          <AuthProvider>
            <CartProvider>
              <NetworkBanner />
              {children}
            </CartProvider>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
