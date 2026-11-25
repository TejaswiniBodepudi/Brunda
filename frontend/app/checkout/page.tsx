'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Info,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { useCart } from '@/lib/cart/CartContext';
import { useI18n } from '@/lib/i18n';
import {
  AddressItem,
  checkoutBoutiqueOrder,
  createAddress,
  fetchAddresses,
  initiateOrderPayment,
  markOrderPaymentFailed,
  OrderRecord,
  verifyOrderPayment,
} from '@/lib/api/dashboards';
import { ApiError } from '@/lib/api/client';
import { PublicShell } from '@/components/layout/PublicShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

const addressSchema = z.object({
  label: z.string().min(2, 'Enter label (e.g. Home)'),
  recipient_name: z.string().min(2, 'Enter recipient name'),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/, 'Enter valid 10–15 digit phone'),
  line1: z.string().min(4, 'Enter street / door number'),
  area: z.string().min(2, 'Enter locality/area'),
  city: z.string().min(2, 'Enter city'),
  pincode: z.string().regex(/^[0-9]{6}$/, 'Enter valid 6-digit pincode'),
});
type AddressValues = z.infer<typeof addressSchema>;

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, subtotal, deliveryFee, total, stockIssues, refreshServerCart } = useCart();
  const { locale } = useI18n();

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [idempotencyKey] = useState(() => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [paymentModeNote, setPaymentModeNote] = useState<string | null>(null);
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: savingAddr },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: 'Home', city: 'Guntur', recipient_name: user?.full_name || '', phone: user?.phone || '' },
  });

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const list = await fetchAddresses();
      setAddresses(list);
      if (list[0] && !selectedAddressId) {
        setSelectedAddressId(list.find((a) => a.is_default)?.id || list[0].id);
      }
    } catch {
      // handled cleanly
    }
  }, [user, selectedAddressId]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleSaveAddress = async (values: AddressValues) => {
    setErrorMsg(null);
    try {
      const created = await createAddress({
        ...values,
        line2: '',
        landmark: '',
        state: 'Andhra Pradesh',
        is_default: addresses.length === 0,
      });
      await loadAddresses();
      setSelectedAddressId(created.id);
      setShowAddAddress(false);
      reset();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Could not save address.');
    }
  };

  const handleConfirmAndPay = async () => {
    setErrorMsg(null);
    setPaymentModeNote(null);
    if (!selectedAddressId) {
      setErrorMsg('Please select or add a delivery address.');
      return;
    }
    setSubmitting(true);
    try {
      let order = createdOrder;
      if (!order) {
        const res = await checkoutBoutiqueOrder({
          address_id: selectedAddressId,
          coupon_code: couponCode.trim() || undefined,
          idempotency_key: idempotencyKey,
        });
        order = res.order;
        setCreatedOrder(order);
        await refreshServerCart();
      }
      await startPaymentFlow(order);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Checkout failed. Please review your bag.');
    } finally {
      setSubmitting(false);
    }
  };

  const startPaymentFlow = async (order: OrderRecord) => {
    setErrorMsg(null);
    const payInit = await initiateOrderPayment(order.id);
    if (payInit.integration_mode === 'unconfigured' || !payInit.checkout) {
      setPaymentModeNote(
        payInit.note ||
          'Razorpay credentials are not configured on the server. Order saved in pending_payment non-payment mode.'
      );
      return;
    }

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setErrorMsg('Could not load Razorpay Checkout script. Check your internet connection and retry.');
      return;
    }

    const checkout = payInit.checkout;
    const rzp = new window.Razorpay({
      key: checkout.key_id,
      amount: checkout.amount_paise,
      currency: checkout.currency,
      name: 'TEJSTITCH',
      description: `Order ${checkout.order_number}`,
      order_id: checkout.razorpay_order_id,
      prefill: checkout.prefill,
      theme: { color: '#641E36' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verified = await verifyOrderPayment({
            order_id: order.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          setPaymentSuccessOrder(verified.order);
        } catch (err) {
          setErrorMsg(err instanceof ApiError ? err.message : 'Payment signature verification failed.');
        }
      },
      modal: {
        ondismiss: async () => {
          try {
            const updated = await markOrderPaymentFailed(order.id, 'Checkout modal closed before completing payment');
            setCreatedOrder(updated);
          } catch {
            // ignore
          }
          setErrorMsg('Payment was cancelled before completion. You can safely retry payment below.');
        },
      },
    });

    rzp.on('payment.failed', async (resp) => {
      const desc = resp.error?.description || 'Payment failed at gateway';
      try {
        const updated = await markOrderPaymentFailed(order.id, desc);
        setCreatedOrder(updated);
      } catch {
        // ignore
      }
      setErrorMsg(desc);
    });

    rzp.open();
  };

  if (authLoading) {
    return (
      <PublicShell>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-tejstitch-wine font-semibold">Loading checkout...</div>
      </PublicShell>
    );
  }

  if (!user) {
    return (
      <PublicShell>
        <div className="max-w-lg mx-auto px-4 py-16">
          <Card className="p-8 text-center space-y-4 bg-white">
            <ShoppingBag className="w-10 h-10 text-tejstitch-wine mx-auto" />
            <h1 className="font-editorial text-2xl font-bold text-tejstitch-wine">
              {locale === 'te' ? 'చెకౌట్ కోసం లాగిన్ అవ్వండి' : 'Sign in to complete your order'}
            </h1>
            <p className="text-sm text-stone-600">
              Your bag items will automatically sync to your account once you sign in.
            </p>
            <div className="flex gap-3 justify-center">
              <Link href="/login">
                <Button variant="primary">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Create Account</Button>
              </Link>
            </div>
          </Card>
        </div>
      </PublicShell>
    );
  }

  if (user.role !== 'customer') {
    return (
      <PublicShell>
        <div className="max-w-lg mx-auto px-4 py-16">
          <Card className="p-8 text-center space-y-4 bg-white">
            <AlertCircle className="w-10 h-10 text-amber-700 mx-auto" />
            <h1 className="font-editorial text-2xl font-bold text-tejstitch-wine">Customer Account Required</h1>
            <p className="text-sm text-stone-600">
              You are currently signed in as <strong>{user.role}</strong>. Please use a customer account to place boutique orders.
            </p>
            <Link href="/dashboard">
              <Button>Back to My Dashboard</Button>
            </Link>
          </Card>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link href="/boutique" className="inline-flex items-center gap-1.5 text-sm font-semibold text-tejstitch-wine hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Boutique
        </Link>

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-tejstitch-wine">
          {locale === 'te' ? 'సురక్షిత చెకౌట్' : 'Secure Boutique Checkout'}
        </h1>

        {errorMsg && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {paymentSuccessOrder ? (
          <Card className="p-8 bg-white space-y-4 max-w-2xl">
            <Badge variant="success">Payment Verified on Backend</Badge>
            <h2 className="font-editorial text-3xl font-bold text-tejstitch-wine">
              Order {paymentSuccessOrder.order_number} Confirmed!
            </h2>
            <p className="text-sm text-stone-700">
              Total Paid: <strong>₹{paymentSuccessOrder.total_inr}</strong> • Status:{' '}
              <strong>{paymentSuccessOrder.status.replace(/_/g, ' ')}</strong>
            </p>
            <Link href="/dashboard/customer">
              <Button size="lg">Track Order in My Dashboard</Button>
            </Link>
          </Card>
        ) : createdOrder && paymentModeNote ? (
          <Card className="p-8 bg-white space-y-4 max-w-2xl border-2 border-amber-300">
            <div className="flex items-center gap-2 text-amber-800 font-bold">
              <Info className="w-5 h-5" />
              <span>Development Non-Payment Mode (Razorpay Keys Not Configured)</span>
            </div>
            <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
              Order {createdOrder.order_number} Saved ({createdOrder.status})
            </h2>
            <p className="text-sm text-stone-700">{paymentModeNote}</p>
            <p className="text-sm font-semibold text-tejstitch-charcoal">
              Authoritative Server Total: ₹{createdOrder.total_inr} (Delivery: ₹{createdOrder.delivery_fee_inr})
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => startPaymentFlow(createdOrder)}>
                <RefreshCw className="w-4 h-4" />
                Retry Payment Check
              </Button>
              <Link href="/dashboard/customer">
                <Button variant="outline">View Order in Dashboard</Button>
              </Link>
            </div>
          </Card>
        ) : items.length === 0 && !createdOrder ? (
          <Card className="p-8 bg-white text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-tejstitch-rose mx-auto" />
            <h2 className="font-editorial text-2xl font-bold text-tejstitch-charcoal">Your shopping bag is empty</h2>
            <Link href="/boutique">
              <Button>Explore Boutique</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              {/* Step 1: Delivery Address */}
              <Card className="p-6 bg-white space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-wine flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    1. Select Delivery Address
                  </h2>
                  <Button variant="outline" size="sm" onClick={() => setShowAddAddress(!showAddAddress)}>
                    <Plus className="w-4 h-4" />
                    Add Address
                  </Button>
                </div>

                {addresses.length === 0 ? (
                  <p className="text-sm text-stone-600">No saved address yet. Please add one below.</p>
                ) : (
                  <div className="space-y-2.5">
                    {addresses.map((a) => (
                      <label
                        key={a.id}
                        className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                          selectedAddressId === a.id
                            ? 'border-tejstitch-wine bg-tejstitch-cream'
                            : 'border-tejstitch-beige bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="delivery_address"
                          checked={selectedAddressId === a.id}
                          onChange={() => setSelectedAddressId(a.id)}
                          className="mt-1"
                        />
                        <div className="text-sm">
                          <p className="font-bold text-tejstitch-charcoal">
                            {a.label} — {a.recipient_name} ({a.phone})
                          </p>
                          <p className="text-stone-600">
                            {a.line1}, {a.area}, {a.city} - {a.pincode}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {showAddAddress && (
                  <form onSubmit={handleSubmit(handleSaveAddress)} className="pt-4 border-t border-tejstitch-beige space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input label="Label" error={errors.label?.message} {...register('label')} />
                      <Input label="Recipient Name" error={errors.recipient_name?.message} {...register('recipient_name')} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
                      <Input label="Pincode" error={errors.pincode?.message} {...register('pincode')} />
                    </div>
                    <Input label="Door No. & Street" error={errors.line1?.message} {...register('line1')} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input label="Area / Locality" error={errors.area?.message} {...register('area')} />
                      <Input label="City" error={errors.city?.message} {...register('city')} />
                    </div>
                    <Button type="submit" disabled={savingAddr}>
                      {savingAddr ? 'Saving...' : 'Save Address'}
                    </Button>
                  </form>
                )}
              </Card>

              {/* Step 2: Review Items */}
              <Card className="p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  2. Review Items ({createdOrder ? createdOrder.items.length : items.length})
                </h2>
                <div className="space-y-3">
                  {items.map((item) => {
                    const img =
                      item.product.images?.find((i) => i.is_primary)?.image_url || item.product.images?.[0]?.image_url;
                    return (
                      <div key={item.key} className="flex items-center gap-3 p-3 rounded-xl bg-tejstitch-cream">
                        <SafeImage src={img} alt={item.product.name} className="w-16 h-16 rounded-lg shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm truncate">{item.product.name}</p>
                          <p className="text-xs text-stone-500">
                            {item.variant ? `${item.variant.size} • ${item.variant.color_name}` : 'Standard'} • Qty:{' '}
                            {item.quantity}
                          </p>
                        </div>
                        <span className="font-bold text-tejstitch-wine">₹{(item.unitPrice * item.quantity).toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Summary & Pay */}
            <div className="lg:col-span-5">
              <Card className="p-6 bg-white space-y-4 sticky top-24">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">3. Payment Summary</h2>

                <Input
                  label="Coupon Code (Optional)"
                  placeholder="Enter valid coupon if issued"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />

                <div className="space-y-2 text-sm border-t border-tejstitch-beige pt-4">
                  <div className="flex justify-between">
                    <span className="text-stone-600">Item Subtotal</span>
                    <span className="font-semibold">₹{(createdOrder ? Number(createdOrder.subtotal_inr) : subtotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-600">Delivery Charges (Free ≥ ₹999)</span>
                    <span className="font-semibold">
                      {(createdOrder ? Number(createdOrder.delivery_fee_inr) : deliveryFee) === 0
                        ? 'FREE'
                        : `₹${(createdOrder ? Number(createdOrder.delivery_fee_inr) : deliveryFee).toFixed(2)}`}
                    </span>
                  </div>
                  {createdOrder && Number(createdOrder.discount_inr) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Coupon Discount</span>
                      <span>-₹{createdOrder.discount_inr}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t border-tejstitch-beige pt-3">
                    <span>Final Payable</span>
                    <span className="text-tejstitch-wine text-2xl">
                      ₹{(createdOrder ? Number(createdOrder.total_inr) : total).toFixed(2)}
                    </span>
                  </div>
                </div>

                {stockIssues.length > 0 && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                    Please fix stock quantities in your bag before placing the order.
                  </div>
                )}

                <Button
                  size="lg"
                  className="w-full"
                  disabled={submitting || stockIssues.length > 0 || (!selectedAddressId && !createdOrder)}
                  onClick={handleConfirmAndPay}
                >
                  <CreditCard className="w-5 h-5" />
                  {submitting
                    ? 'Processing...'
                    : createdOrder
                      ? 'Retry Payment'
                      : 'Confirm Order & Proceed to Payment'}
                </Button>

                <p className="text-xs text-stone-500 flex items-start gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-tejstitch-wine shrink-0 mt-0.5" />
                  <span>
                    Prices, stock, and Razorpay signatures are verified strictly by the Django backend. No card details
                    are ever stored.
                  </span>
                </p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
