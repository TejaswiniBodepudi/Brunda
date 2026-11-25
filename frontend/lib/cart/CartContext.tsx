'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ProductItem, ProductVariantItem } from '@/lib/api/catalog';
import {
  addServerCartItem,
  deleteServerCartItem,
  fetchServerCartSummary,
  syncServerCart,
  syncServerWishlist,
  toggleServerWishlist,
  updateServerCartItem,
} from '@/lib/api/dashboards';
import { ApiError } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/AuthContext';

export interface CartEntry {
  key: string;
  serverId?: string;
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
  syncedWithServer: boolean;
  deliveryFee: number;
  total: number;
  stockIssues: Array<{ cart_item_id: string; product_name?: string; reason: string }>;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: ProductItem, variant?: ProductVariantItem | null, quantity?: number) => Promise<void>;
  updateQuantity: (key: string, quantity: number) => Promise<void>;
  removeFromCart: (key: string) => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  refreshServerCart: () => Promise<void>;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  wishlistIds: [],
  isDrawerOpen: false,
  toastMessage: null,
  syncedWithServer: false,
  deliveryFee: 0,
  total: 0,
  stockIssues: [],
  openDrawer: () => {},
  closeDrawer: () => {},
  addToCart: async () => {},
  updateQuantity: async () => {},
  removeFromCart: async () => {},
  toggleWishlist: async () => {},
  isWishlisted: () => false,
  refreshServerCart: async () => {},
  totalItems: 0,
  subtotal: 0,
});

const CART_STORAGE_KEY = 'tejstitch_v2_cart';
const WISHLIST_STORAGE_KEY = 'tejstitch_v2_wishlist';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [syncedWithServer, setSyncedWithServer] = useState(false);
  const [serverTotals, setServerTotals] = useState<{
    subtotal: number;
    deliveryFee: number;
    total: number;
    stockIssues: Array<{ cart_item_id: string; product_name?: string; reason: string }>;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const applyServerSummary = useCallback((summary: Awaited<ReturnType<typeof fetchServerCartSummary>>) => {
    const mapped: CartEntry[] = summary.items.map((ci) => {
      const unitPrice = Number(ci.variant_detail?.price_override_inr || ci.product_detail.price_inr || 0);
      return {
        key: `${ci.product}_${ci.variant || 'default'}`,
        serverId: ci.id,
        product: ci.product_detail,
        variant: ci.variant_detail,
        quantity: ci.quantity,
        unitPrice,
      };
    });
    setItems(mapped);
    setServerTotals({
      subtotal: Number(summary.subtotal_inr),
      deliveryFee: Number(summary.delivery_fee_inr),
      total: Number(summary.total_inr),
      stockIssues: summary.stock_issues || [],
    });
    setSyncedWithServer(true);
  }, []);

  const refreshServerCart = useCallback(async () => {
    if (!user || user.role !== 'customer') return;
    const summary = await fetchServerCartSummary();
    applyServerSummary(summary);
  }, [user, applyServerSummary]);

  // Initial load from localStorage for guest browsing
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

  // Sync guest cart & wishlist with Django once authenticated as customer
  useEffect(() => {
    if (!user || user.role !== 'customer') {
      setSyncedWithServer(false);
      setServerTotals(null);
      return;
    }

    let cancelled = false;
    async function syncOnLogin() {
      try {
        let guestCart: CartEntry[] = [];
        let guestWish: string[] = [];
        try {
          const rc = localStorage.getItem(CART_STORAGE_KEY);
          if (rc) guestCart = JSON.parse(rc);
          const rw = localStorage.getItem(WISHLIST_STORAGE_KEY);
          if (rw) guestWish = JSON.parse(rw);
        } catch {
          // ignore
        }

        const summary =
          guestCart.length > 0
            ? await syncServerCart(
                guestCart.map((g) => ({
                  product: g.product.id,
                  variant: g.variant?.id || null,
                  quantity: g.quantity,
                }))
              )
            : await fetchServerCartSummary();

        if (!cancelled) {
          applyServerSummary(summary);
          localStorage.removeItem(CART_STORAGE_KEY);
        }

        if (guestWish.length > 0) {
          const wishRes = await syncServerWishlist(guestWish);
          if (!cancelled) {
            setWishlistIds(wishRes.items.map((w) => w.product));
            localStorage.removeItem(WISHLIST_STORAGE_KEY);
          }
        }
      } catch {
        // Retain local state if offline
      }
    }

    syncOnLogin();
    return () => {
      cancelled = true;
    };
  }, [user, applyServerSummary]);

  useEffect(() => {
    if (syncedWithServer) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  }, [items, syncedWithServer]);

  useEffect(() => {
    if (syncedWithServer) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore
    }
  }, [wishlistIds, syncedWithServer]);

  const addToCart = async (product: ProductItem, variant: ProductVariantItem | null = null, quantity = 1) => {
    const selectedVar = variant || product.variants[0] || null;
    if (selectedVar && selectedVar.stock_quantity <= 0) {
      showToast('Selected variant is out of stock.');
      return;
    }

    if (user?.role === 'customer') {
      try {
        await addServerCartItem(product.id, selectedVar?.id || null, quantity);
        await refreshServerCart();
        showToast(`Added "${product.name}" to bag`);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not add item to bag');
      }
      return;
    }

    const key = `${product.id}_${selectedVar?.id || 'default'}`;
    const unitPrice = Number(selectedVar?.price_override_inr || product.price_inr || 0);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      const nextQty = existing ? existing.quantity + quantity : quantity;
      if (selectedVar && nextQty > selectedVar.stock_quantity) {
        showToast(`Only ${selectedVar.stock_quantity} left in stock.`);
        return prev;
      }
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { key, product, variant: selectedVar, quantity, unitPrice }];
    });
    showToast(`Added "${product.name}" to bag`);
  };

  const updateQuantity = async (key: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(key);
      return;
    }
    const target = items.find((i) => i.key === key);
    if (user?.role === 'customer' && target?.serverId) {
      try {
        await updateServerCartItem(target.serverId, quantity);
        await refreshServerCart();
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Quantity exceeds available stock');
      }
      return;
    }
    if (target?.variant && quantity > target.variant.stock_quantity) {
      showToast(`Only ${target.variant.stock_quantity} left in stock.`);
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  };

  const removeFromCart = async (key: string) => {
    const target = items.find((i) => i.key === key);
    if (user?.role === 'customer' && target?.serverId) {
      await deleteServerCartItem(target.serverId);
      await refreshServerCart();
      return;
    }
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const toggleWishlist = async (productId: string, productName?: string) => {
    if (user?.role === 'customer') {
      try {
        const res = await toggleServerWishlist(productId);
        setWishlistIds((prev) =>
          res.wishlisted ? Array.from(new Set([...prev, productId])) : prev.filter((id) => id !== productId)
        );
        showToast(res.wishlisted ? `Saved ${productName || 'item'} to wishlist` : 'Removed from wishlist');
      } catch {
        showToast('Could not update wishlist');
      }
      return;
    }
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from wishlist' : `Saved ${productName || 'item'} to wishlist`);
      return next;
    });
  };

  const isWishlisted = (productId: string) => wishlistIds.includes(productId);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const localSubtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const subtotal = serverTotals ? serverTotals.subtotal : localSubtotal;
  const deliveryFee = serverTotals ? serverTotals.deliveryFee : subtotal === 0 || subtotal >= 999 ? 0 : 40;
  const total = serverTotals ? serverTotals.total : subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        isDrawerOpen,
        toastMessage,
        syncedWithServer,
        deliveryFee,
        total,
        stockIssues: serverTotals?.stockIssues || [],
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeFromCart,
        toggleWishlist,
        isWishlisted,
        refreshServerCart,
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
