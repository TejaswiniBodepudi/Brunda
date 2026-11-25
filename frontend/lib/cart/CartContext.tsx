'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ProductItem, ProductVariantItem } from '@/lib/api/catalog';

export interface CartEntry {
  key: string;
  product: ProductItem;
  variant: ProductVariantItem | null;
  quantity: number;
  unitPrice: number;
}

interface CartContextValue {
  items: CartEntry[];
  wishlistIds: string[];
  isDrawerOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: ProductItem, variant?: ProductVariantItem | null, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  wishlistIds: [],
  isDrawerOpen: false,
  toastMessage: null,
  openDrawer: () => {},
  closeDrawer: () => {},
  addToCart: () => {},
  updateQuantity: () => {},
  removeFromCart: () => {},
  toggleWishlist: () => {},
  isWishlisted: () => false,
  totalItems: 0,
  subtotal: 0,
});

const CART_STORAGE_KEY = 'tejstitch_v2_cart';
const WISHLIST_STORAGE_KEY = 'tejstitch_v2_wishlist';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) setItems(JSON.parse(rawCart));
      const rawWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (rawWish) setWishlistIds(JSON.parse(rawWish));
    } catch {
      // Ignore invalid local storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore
    }
  }, [wishlistIds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const addToCart = (product: ProductItem, variant: ProductVariantItem | null = null, quantity = 1) => {
    const key = `${product.id}_${variant?.id || 'default'}`;
    const unitPrice = Number(variant?.price_override_inr || product.price_inr || 0);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { key, product, variant, quantity, unitPrice }];
    });
    showToast(`Added "${product.name}" to bag`);
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(key);
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  };

  const removeFromCart = (key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const toggleWishlist = (productId: string, productName?: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from wishlist' : `Saved ${productName || 'item'} to wishlist`);
      return next;
    });
  };

  const isWishlisted = (productId: string) => wishlistIds.includes(productId);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        isDrawerOpen,
        toastMessage,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeFromCart,
        toggleWishlist,
        isWishlisted,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
