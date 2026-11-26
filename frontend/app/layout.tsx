import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Telugu, Playfair_Display } from 'next/font/google';
import './globals.css';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/lib/auth/AuthContext';
import { CartProvider } from '@/lib/cart/CartContext';
import { NetworkBanner } from '@/components/ui/NetworkBanner';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-editorial', display: 'swap' });
const notoTelugu = Noto_Sans_Telugu({ subsets: ['telugu'], weight: ['400', '500', '600', '700'], variable: '--font-telugu', display: 'swap' });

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
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${notoTelugu.variable}`}>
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
