'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, Scissors, Plus, Minus, Truck, Sparkles } from 'lucide-react';
import { store } from '@/lib/store';
import { CartItem } from '@/lib/types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, onOpenCheckout }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const update = () => setCartItems(store.getCart());
    update();
    return store.subscribe(update);
  }, []);

  if (!isOpen) return null;

  const subtotal = store.getCartTotal();
  const freeShippingThreshold = 2500;
  const amountNeededForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  const handleUpdateQuantity = (cartItemId: string, delta: number, currentQty: number) => {
    store.updateCartQuantity(cartItemId, currentQty + delta);
  };

  const handleRemove = (cartItemId: string) => {
    store.removeFromCart(cartItemId);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-md flex justify-end animate-fade-in">
      <div className="bg-[#FAF7F2] w-full max-w-md h-full shadow-2xl flex flex-col justify-between border-l border-[#E6DEC9] relative">
        {/* Header */}
        <div className="p-5 bg-[#1A1817] text-[#FAF7F2] flex justify-between items-center border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-amber-600 to-amber-700 flex items-center justify-center shadow">
              <ShoppingBag className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <h2 className="font-editorial text-lg font-bold text-white">Your Shopping Bag ({cartItems.length})</h2>
              <p className="text-[10px] text-stone-400">Handcrafted Couture & Custom Fit</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-full text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Express Delivery Bar */}
        <div className="bg-[#F2ECE1] p-3 border-b border-[#E6DEC9] space-y-1 text-xs">
          <div className="flex justify-between items-center text-[11px] font-bold text-stone-800">
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-[#A93226]" />
              {amountNeededForFreeShipping === 0 ? (
                <span className="text-emerald-800 font-bold">🎉 Unlocked FREE Express Doorstep Delivery!</span>
              ) : (
                <span>Add <strong>₹{amountNeededForFreeShipping.toLocaleString()}</strong> more for FREE Delivery</span>
              )}
            </span>
            <span className="text-stone-500 font-mono">{freeShippingProgress}%</span>
          </div>

          <div className="w-full bg-stone-300 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-[#A93226] to-amber-600 h-full transition-all duration-300"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* Cart List with Defensive Resolution */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {cartItems.length === 0 ? (
            <div className="text-center py-20 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#F2ECE1] flex items-center justify-center mx-auto text-stone-400 border border-[#E6DEC9]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-editorial text-lg font-bold text-stone-800">Your bag is empty</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
                  Discover ready-to-wear silhouettes from local boutiques or design a custom look.
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-xl shadow hover:bg-stone-800 transition-colors"
              >
                Explore Collections
              </button>
            </div>
          ) : (
            cartItems.map((item) => {
              // DEFENSIVE RESOLUTION PREVENTING RUNTIME CRASHES
              const itemImg = store.getCartItemImage(item);
              const itemName = store.getCartItemName(item);
              const boutiqueName = store.getCartItemBoutique(item);
              const itemTotal = (item.price || 0) * (item.quantity || 1);

              return (
                <div 
                  key={item.id} 
                  className="bg-white p-4 rounded-2xl border border-[#E6DEC9] shadow-sm hover:shadow-fashion transition-all flex gap-3.5 items-center relative group"
                >
                  <img 
                    src={itemImg} 
                    alt={itemName} 
                    className="w-18 h-22 object-cover rounded-xl bg-stone-100 border border-stone-200 shrink-0" 
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80';
                    }}
                  />

                  <div className="flex-1 text-xs space-y-1.5">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] text-amber-800 uppercase font-bold tracking-wider bg-amber-50 px-2 py-0.5 rounded">
                        {boutiqueName}
                      </span>
                      <button 
                        onClick={() => handleRemove(item.id)} 
                        className="p-1 text-stone-400 hover:text-rose-600 transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h4 className="font-bold text-stone-900 line-clamp-1">{itemName}</h4>
                    <p className="text-stone-500 text-[11px]">Size: <strong>{item.size || 'M'}</strong> | Color: {item.color || 'Standard'}</p>
                    
                    {item.isCustomStitch && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#A93226] bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <Scissors className="w-2.5 h-2.5 text-[#A93226]" />
                        Custom Design Spec Attached
                      </span>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-stone-100">
                      {/* Quantity Controls */}
                      <div className="flex items-center border border-stone-200 rounded-lg bg-stone-50">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, -1, item.quantity)}
                          className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-l-lg transition-colors"
                          title="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 font-bold text-stone-900 text-xs">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, 1, item.quantity)}
                          className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-r-lg transition-colors"
                          title="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-bold text-stone-900 text-sm">₹{itemTotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Subtotal & Checkout Button */}
        {cartItems.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E6DEC9] space-y-3">
            <div className="space-y-1.5 text-xs text-stone-700">
              <div className="flex justify-between">
                <span>Cart Subtotal ({cartItems.length} items):</span>
                <span className="font-bold">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[11px] text-stone-500">
                <span>Delivery:</span>
                <span>{amountNeededForFreeShipping === 0 ? 'FREE' : '₹99'}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                <span>Estimated Total:</span>
                <span className="text-[#A93226]">₹{(subtotal + (amountNeededForFreeShipping === 0 ? 0 : 99)).toLocaleString()}</span>
              </div>
            </div>

            <button
              onClick={() => { onClose(); onOpenCheckout(); }}
              className="w-full py-3.5 bg-gradient-to-r from-[#A93226] to-[#8E281F] hover:from-[#8E281F] hover:to-[#701E17] text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              PROCEED TO CHECKOUT <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
