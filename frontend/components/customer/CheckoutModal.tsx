'use client';

import React, { useState } from 'react';
import { 
  X, ShoppingBag, Truck, CreditCard, Check, 
  MapPin, AlertCircle, Building2, Store 
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order, CartItem } from '@/lib/types';

interface CheckoutModalProps {
  onClose: () => void;
  onOrderComplete: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ onClose, onOrderComplete }) => {
  const cart = store.getCart();
  const subtotal = store.getCartTotal();
  const deliveryFee = 99;
  const tax = Math.round(subtotal * 0.05);
  const grandTotal = subtotal + deliveryFee + tax;

  const [address, setAddress] = useState(store.getCurrentUser().address);
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('UPI');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Group items by boutique for split fulfillment display
  const itemsByBoutique: Record<string, CartItem[]> = {};
  cart.forEach(item => {
    const bName = item.product.boutiqueName;
    if (!itemsByBoutique[bName]) itemsByBoutique[bName] = [];
    itemsByBoutique[bName].push(item);
  });

  const boutiqueCount = Object.keys(itemsByBoutique).length;

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      setErrorMsg('Enter a delivery address to continue.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);

    try {
      // Keep a brief delay for demo feedback; no payment is processed.
      await new Promise(r => setTimeout(r, 800));

      const selectedTailorId = cart.find(item => item.designSpec?.selectedTailorId)?.designSpec?.selectedTailorId;
      const newOrder = store.placeOrder(paymentMethod, address, selectedTailorId);
      setIsProcessing(false);
      onOrderComplete(newOrder);
    } catch (err: unknown) {
      setIsProcessing(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place the demo order.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-[#FAF7F2] w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl border border-[#E6DEC9] relative max-h-[92vh] flex flex-col">
        {/* Close */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="p-6 bg-[#1A1817] text-[#FAF7F2] flex justify-between items-center">
          <div>
            <span className="text-[10px] font-mono text-amber-300 uppercase tracking-widest">
              TEJSTITCH CHECKOUT · DEMO
            </span>
            <h2 className="font-editorial text-2xl font-bold text-white">Order Review & Payment</h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-stone-300 bg-stone-800 px-3 py-1.5 rounded-full border border-stone-700">
            <CreditCard className="w-4 h-4 text-amber-300" />
            <span>No real payment</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <p className="text-xs text-stone-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            Prototype checkout only. Payment choices are illustrative; no payment gateway is connected and no charge will be made.
          </p>

          {/* Split Fulfillment Alert if multi-boutique */}
          {boutiqueCount > 1 && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <Store className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Multi-Boutique Order detected ({boutiqueCount} Boutiques)</span>
              </div>
              <p className="text-[11px] text-amber-800">
                Your items originate from different verified boutique locations. Tejstitch will handle split-fulfillment logistics cleanly with dedicated package tracking.
              </p>
            </div>
          )}

          {/* Cart Items Summary */}
          <div className="space-y-4">
            <h3 className="font-editorial font-bold text-stone-900 text-sm border-b border-stone-200 pb-1">
              Order Items ({cart.length})
            </h3>

            {Object.entries(itemsByBoutique).map(([bName, items]) => (
              <div key={bName} className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-3">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wide flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-[#A93226]" /> Boutique: {bName}
                </span>

                {items.map((item) => {
                  const img = store.getCartItemImage(item);
                  const name = store.getCartItemName(item);
                  return (
                    <div key={item.id} className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-3">
                        <img src={img} alt={name} className="w-12 h-14 object-cover rounded-lg bg-stone-100" />
                        <div>
                          <h4 className="font-bold text-stone-900">{name}</h4>
                          <p className="text-[11px] text-stone-500">Size: {item.size} | Color: {item.color} | Qty: {item.quantity}</p>
                          {item.isCustomStitch && (
                            <span className="text-[10px] font-bold text-[#A93226] bg-rose-50 px-2 py-0.5 rounded">Custom Stitching Attached</span>
                          )}
                        </div>
                      </div>
                      <span className="font-bold text-stone-900 text-sm">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Shipping Address */}
          <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-2">
            <label className="block text-xs font-bold text-stone-900 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-[#A93226]" /> SHIPPING & DELIVERY ADDRESS
            </label>
            <textarea 
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              aria-label="Shipping and delivery address"
              className="w-full bg-[#FAF7F2] border border-[#E6DEC9] rounded-xl p-2.5 text-xs text-stone-900 font-medium"
            />
          </div>

          {/* Payment Method Selector */}
          <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-3">
            <label className="block text-xs font-bold text-stone-900 flex items-center gap-1">
              <CreditCard className="w-4 h-4 text-emerald-700" /> SELECT DEMO PAYMENT METHOD
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
              {(['UPI', 'Card', 'NetBanking', 'CashOnDelivery'] as const).map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={`py-3 px-2 rounded-xl border-2 transition-all ${
                    paymentMethod === method ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900' : 'border-stone-200 bg-stone-50 text-stone-700'
                  }`}
                >
                  {method === 'UPI' ? 'Google Pay / PhonePe UPI' : method}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cost Breakdown */}
          <div className="bg-[#FAF7F2] p-4 rounded-2xl border border-[#E6DEC9] space-y-2 text-xs text-stone-700">
            <div className="flex justify-between">
              <span>Items Subtotal:</span>
              <span className="font-bold">₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Estimated delivery fee (demo):</span>
              <span className="font-bold">₹{deliveryFee}</span>
            </div>
            <div className="flex justify-between">
              <span>Estimated tax (demo, 5%):</span>
              <span className="font-bold">₹{tax}</span>
            </div>
            <div className="pt-2 border-t border-stone-300 flex justify-between text-base font-bold text-stone-900">
              <span>Grand Total:</span>
              <span className="text-[#A93226]">₹{grandTotal.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-[#E6DEC9] flex justify-between items-center">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-stone-600 text-xs font-bold hover:underline"
          >
            Cancel
          </button>

          <button
            disabled={isProcessing}
            onClick={handlePlaceOrder}
            className="px-8 py-3.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
          >
            {isProcessing ? 'Placing Demo Order...' : `PLACE DEMO ORDER (₹${grandTotal.toLocaleString()})`}
          </button>
        </div>
      </div>
    </div>
  );
};
