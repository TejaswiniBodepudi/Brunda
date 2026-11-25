'use client';

import React, { useState, useEffect } from 'react';
import { Scissors, Package } from 'lucide-react';
import { store } from '@/lib/store';
import { UserRole, Product, Boutique, Collection, Order, DesignSpec, MeasurementRecord } from '@/lib/types';
import { Header } from '@/components/layout/Header';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { HomePage } from '@/components/customer/HomePage';
import { DiscoveryFeed } from '@/components/customer/DiscoveryFeed';
import { MixAndMatchCanvas } from '@/components/customer/MixAndMatchCanvas';
import { CustomStitchingFlow } from '@/components/customer/CustomStitchingFlow';
import { GuidedMeasurementModal } from '@/components/customer/GuidedMeasurementModal';
import { ProductDetailModal } from '@/components/customer/ProductDetailModal';
import { CheckoutModal } from '@/components/customer/CheckoutModal';
import { OrderTrackingTimeline } from '@/components/customer/OrderTrackingTimeline';
import { AlterationFlowModal } from '@/components/customer/AlterationFlowModal';
import { FitProfileView } from '@/components/customer/FitProfileView';
import { CustomerDashboard } from '@/components/customer/CustomerDashboard';
import { BoutiqueDashboard } from '@/components/boutique/BoutiqueDashboard';
import { TailorDashboard } from '@/components/tailor/TailorDashboard';
import { DeliveryAgentDashboard } from '@/components/delivery/DeliveryAgentDashboard';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { LoginModal } from '@/components/auth/LoginModal';
import { CartDrawer } from '@/components/layout/CartDrawer';

export default function App() {
  const [role, setRole] = useState<UserRole>('customer');
  const [activeTab, setActiveTab] = useState<string>('home');

  // Modals & Overlays State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customizationProduct, setCustomizationProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isMeasurementModalOpen, setIsMeasurementModalOpen] = useState<boolean>(false);
  const [activeDesignSpec, setActiveDesignSpec] = useState<DesignSpec | null>(null);
  const [alterationOrder, setAlterationOrder] = useState<Order | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sync role updates
  useEffect(() => {
    const updateRole = () => setRole(store.getRole());
    updateRole();
    return store.subscribe(updateRole);
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setActiveTab('discover');
  };

  const handleOpenMeasurement = (spec: DesignSpec) => {
    setActiveDesignSpec(spec);
    setIsMeasurementModalOpen(true);
  };

  const handleMeasurementComplete = (record: MeasurementRecord) => {
    setIsMeasurementModalOpen(false);
    if (activeDesignSpec) {
      const existingProfile = store.getFitProfiles().find(profile => profile.userId === record.userId);
      store.saveFitProfile({
        id: existingProfile?.id || `fit_${record.userId}`,
        userId: record.userId,
        profileName: existingProfile?.profileName || `My ${record.garmentType} Fit`,
        bodyShape: existingProfile?.bodyShape,
        heightInches: existingProfile?.heightInches,
        measurements: [
          ...(existingProfile?.measurements || []).filter(item => item.garmentType !== record.garmentType),
          record
        ],
        favoriteTailorId: existingProfile?.favoriteTailorId,
        notes: existingProfile?.notes,
        isDefault: existingProfile?.isDefault ?? true
      });
      const designSpec = { ...activeDesignSpec, measurementRecordId: record.id };
      setActiveDesignSpec(designSpec);

      const customProductId = `custom_prod_${Date.now()}`;
      const customProduct: Product = {
        id: customProductId,
        boutiqueId: 'btq_1',
        boutiqueName: 'Zari & Silk Studio',
        name: `Custom ${designSpec.garmentType} (${designSpec.neckStyle})`,
        price: designSpec.estimatedPrice || 3499,
        category: ['Blouse', 'Kurti', 'Saree', 'Lehenga', 'Dress', 'Shirt', 'Pants', 'Skirt', 'Dupatta', 'Anarkali'].includes(designSpec.garmentType)
          ? designSpec.garmentType as Product['category']
          : 'Blouse',
        description: `Custom ${designSpec.garmentType} with ${designSpec.embroideryDetails}`,
        craft: designSpec.embroideryDetails,
        fabric: designSpec.fabricChoice,
        region: 'Telangana',
        location: 'Hyderabad',
        occasions: ['Custom'],
        deliveryEstimate: '7–10 days',
        images: {
          front: designSpec.referenceImages[0] || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'
        },
        colors: [designSpec.colorChoice],
        tags: ['Custom Stitch'],
        readyToWear: false,
        supportsCustomStitch: true,
        supportsMixMatch: false,
        variants: [{ id: 'var_custom', productId: customProductId, size: 'Custom', color: designSpec.colorChoice, colorHex: '#A93226', quantity: 10, reservedQuantity: 0, sku: 'TS-CUSTOM' }],
        rating: 5.0,
        reviewsCount: 1,
        createdAt: new Date().toISOString()
      };

      store.addToCart({
        id: `custom_cart_${Date.now()}`,
        productId: customProduct.id,
        product: customProduct,
        variantId: 'var_custom',
        size: 'Custom Fit',
        color: designSpec.colorChoice,
        quantity: 1,
        price: customProduct.price,
        isCustomStitch: true,
        designSpec
      });
      setIsCartOpen(true);
    }
  };

  const handleOrderComplete = (order: Order) => {
    setIsCheckoutOpen(false);
    setActiveTab('orders');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A1817]">
      {/* Central Header */}
      <Header 
        onOpenCart={() => setIsCartOpen(true)}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onSearch={handleSearch}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Role-Based Content Area */}
      <main className="flex-1 pt-6 px-0 sm:px-4">
        {/* CUSTOMER PERSONA VIEWS */}
        {role === 'customer' && (
          <>
            {activeTab === 'home' && (
              <HomePage 
                onSelectProduct={(p) => setSelectedProduct(p)}
                onSelectBoutique={(b) => setActiveTab('discover')}
                onNavigate={(tab) => setActiveTab(tab)}
                onSearch={handleSearch}
                onOpenMixMatch={() => setActiveTab('mix_match')}
                onOpenCustomStitch={() => {
                  setCustomizationProduct(null);
                  setActiveTab('custom_stitch');
                }}
              />
            )}

            {activeTab === 'discover' && (
              <DiscoveryFeed 
                onSelectProduct={(p) => setSelectedProduct(p)}
                onOpenMixMatch={() => setActiveTab('mix_match')}
                initialQuery={searchQuery}
              />
            )}

            {activeTab === 'mix_match' && (
              <MixAndMatchCanvas 
                onOpenCart={() => setIsCartOpen(true)}
              />
            )}

            {activeTab === 'custom_stitch' && (
              <CustomStitchingFlow 
                initialProduct={customizationProduct || undefined}
                onOpenMeasurementFlow={handleOpenMeasurement}
              />
            )}

            {activeTab === 'orders' && (
              <CustomerDashboard 
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenAlteration={(ord) => setAlterationOrder(ord)}
                onSelectProduct={(p) => setSelectedProduct(p)}
              />
            )}

            {activeTab === 'profile' && <FitProfileView />}
          </>
        )}

        {/* BOUTIQUE OWNER PERSONA VIEW */}
        {role === 'boutique' && <BoutiqueDashboard />}

        {/* TAILOR PERSONA VIEW */}
        {role === 'tailor' && <TailorDashboard />}

        {/* DELIVERY AGENT PERSONA VIEW */}
        {role === 'delivery_agent' && <DeliveryAgentDashboard />}

        {/* ADMIN PERSONA VIEW */}
        {role === 'admin' && <AdminDashboard />}
      </main>

      {/* Mobile Bottom Navigation */}
      {role === 'customer' && (
        <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      )}

      {/* Unified Login / Role Portal Modal */}
      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSelectRole={(r) => {
          store.setRole(r);
          if (r === 'boutique') setActiveTab('boutique_dash');
          else if (r === 'tailor') setActiveTab('tailor_dash');
          else if (r === 'delivery_agent') setActiveTab('delivery_dash');
          else if (r === 'admin') setActiveTab('admin_dash');
          else setActiveTab('home');
        }}
      />

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal 
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onOpenMixMatchWithProduct={() => {
            setSelectedProduct(null);
            setActiveTab('mix_match');
          }}
          onOpenCustomStitchWithProduct={(product) => {
            setCustomizationProduct(product);
            setSelectedProduct(null);
            setActiveTab('custom_stitch');
          }}
          onOpenCart={() => setIsCartOpen(true)}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
      />

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <CheckoutModal 
          onClose={() => setIsCheckoutOpen(false)}
          onOrderComplete={handleOrderComplete}
        />
      )}

      {/* Guided Measurement Modal */}
      {isMeasurementModalOpen && (
        <GuidedMeasurementModal 
          designSpec={activeDesignSpec}
          onClose={() => setIsMeasurementModalOpen(false)}
          onComplete={handleMeasurementComplete}
        />
      )}

      {/* Alteration Modal */}
      {alterationOrder && (
        <AlterationFlowModal 
          order={alterationOrder}
          onClose={() => setAlterationOrder(null)}
        />
      )}
    </div>
  );
}
