'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Heart,
  Home,
  MapPin,
  Plus,
  Ruler,
  Scissors,
  ShoppingBag,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { formatDateLocalized, translateOrderStatus, useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart/CartContext';
import {
  AddressItem,
  addOrderReferenceImage,
  createAddress,
  createMeasurementProfile,
  createStitchingOrder,
  deleteAddress,
  deleteMeasurementProfile,
  fetchAddresses,
  fetchCustomerOverview,
  fetchMeasurementProfiles,
  fetchOrders,
  fetchPaymentHistory,
  fetchRefundList,
  initiateOrderPayment,
  MeasurementProfileItem,
  OrderRecord,
  requestOrderRefund,
  respondToQuotation,
  transitionOrderStatus,
  uploadImageFile,
} from '@/lib/api/dashboards';
import { fetchCategories, fetchTailors, ServiceCategory, TailorItem } from '@/lib/api/catalog';
import { apiRequest } from '@/lib/api/client';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { DashboardNavItem, DashboardShell } from '@/components/dashboard/DashboardShell';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { NotificationConsentCard } from '@/components/dashboard/NotificationConsentCard';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivateMediaImage } from '@/components/ui/PrivateMediaImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

const GARMENT_TEMPLATES: Record<string, Array<{ key: string; en: string; te: string }>> = {
  Blouse: [
    { key: 'bust', en: 'Bust', te: 'ఛాతీ (బస్ట్)' },
    { key: 'waist', en: 'Waist', te: 'నడుము' },
    { key: 'shoulder', en: 'Shoulder', te: 'భుజం' },
    { key: 'blouse_length', en: 'Blouse length', te: 'బ్లౌజ్ పొడవు' },
    { key: 'sleeve_length', en: 'Sleeve length', te: 'చేతుల పొడవు' },
    { key: 'armhole', en: 'Armhole', te: 'ఆర్మ్‌హోల్ (చంక)' },
    { key: 'neck_depth', en: 'Neck depth', te: 'నెక్ లోతు' },
  ],
  Kurti: [
    { key: 'bust', en: 'Bust / Chest', te: 'ఛాతీ' },
    { key: 'waist', en: 'Waist', te: 'నడుము' },
    { key: 'hips', en: 'Hips', te: 'హిప్స్' },
    { key: 'shoulder', en: 'Shoulder', te: 'భుజం' },
    { key: 'garment_length', en: 'Kurti Length', te: 'కుర్తీ పొడవు' },
  ],
  Lehenga: [
    { key: 'waist', en: 'Waist', te: 'నడుము' },
    { key: 'hips', en: 'Hips', te: 'హిప్స్' },
    { key: 'garment_length', en: 'Skirt Length', te: 'లెహంగా పొడవు' },
  ],
};

function CustomerDashboardInner() {
  const { user, refreshUser } = useAuth();
  const { t, locale } = useI18n();
  const { items: bagItems, wishlistIds, subtotal: bagSubtotal } = useCart();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof fetchCustomerOverview>> | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementProfileItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tailors, setTailors] = useState<TailorItem[]>([]);
  const [payments, setPayments] = useState<Awaited<ReturnType<typeof fetchPaymentHistory>>>([]);
  const [refunds, setRefunds] = useState<Awaited<ReturnType<typeof fetchRefundList>>>([]);

  // Measurement form
  const [mName, setMName] = useState('My Measurements');
  const [mGarment, setMGarment] = useState<'Blouse' | 'Kurti' | 'Lehenga'>('Blouse');
  const [mUnit, setMUnit] = useState<'inches' | 'cm'>('inches');
  const [mMethod, setMMethod] = useState<'self' | 'sample_garment' | 'home_assisted'>('self');
  const [mValues, setMValues] = useState<Record<string, string>>({});
  const [mNotes, setMNotes] = useState('');

  // Custom stitching wizard state
  const [sGarmentType, setSGarmentType] = useState('Saree Blouse');
  const [sTailorId, setSTailorId] = useState('');
  const [sMeasurementId, setSMeasurementId] = useState('');
  const [sAddressId, setSAddressId] = useState('');
  const [sSlot, setSSlot] = useState('Tomorrow, 10 AM - 1 PM');
  const [sInstructions, setSInstructions] = useState('');
  const [sRefImages, setSRefImages] = useState<string[]>([]);
  const [uploadingRef, setUploadingRef] = useState(false);

  // Address form
  const [aLabel, setALabel] = useState('Home');
  const [aLine1, setALine1] = useState('');
  const [aArea, setAArea] = useState('Brodipet');
  const [aPincode, setAPincode] = useState('522002');

  // Profile form
  const [pName, setPName] = useState(user?.full_name || '');
  const [pCity, setPCity] = useState(user?.city || 'Guntur');

  // Confirm modal
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, ords, meas, addrs, cats, tlrs, pays, refs] = await Promise.all([
        fetchCustomerOverview(),
        fetchOrders(),
        fetchMeasurementProfiles(),
        fetchAddresses(),
        fetchCategories(),
        fetchTailors(),
        fetchPaymentHistory(),
        fetchRefundList(),
      ]);
      setOverview(ov);
      setOrders(ords);
      setMeasurements(meas);
      setAddresses(addrs);
      setCategories(cats);
      setTailors(tlrs);
      setPayments(pays);
      setRefunds(refs);
      if (tlrs[0] && !sTailorId) setSTailorId(tlrs[0].id);
      if (meas[0] && !sMeasurementId) setSMeasurementId(meas[0].id);
      if (addrs[0] && !sAddressId) setSAddressId(addrs[0].id);
    } catch {
      setError(locale === 'te' ? 'కస్టమర్ డాష్‌బోర్డ్ వివరాలు లోడ్ కాలేదు.' : 'Could not load customer dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [sTailorId, sMeasurementId, sAddressId, locale]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 3500);
  };

  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const fields = GARMENT_TEMPLATES[mGarment] || [];
    const parsedValues = fields
      .filter((f) => mValues[f.key] && Number(mValues[f.key]) > 0)
      .map((f) => ({
        metric_key: f.key,
        label_en: f.en,
        label_te: f.te,
        value: Number(mValues[f.key]).toFixed(2),
      }));
    if (parsedValues.length === 0) {
      showNotice(locale === 'te' ? 'కనీసం ఒక సరైన కొలత విలువను నమోదు చేయండి.' : 'Enter at least one positive measurement value.');
      return;
    }
    await createMeasurementProfile({
      profile_name: mName.trim() || (locale === 'te' ? 'నా కొలత' : 'My Fit'),
      garment_type: mGarment,
      unit: mUnit,
      capture_method: mMethod,
      is_default: measurements.length === 0,
      notes: mNotes,
      values: parsedValues,
    });
    setMValues({});
    setMNotes('');
    showNotice(locale === 'te' ? 'కొలత ప్రొఫైల్ సురక్షితంగా సేవ్ అయింది.' : 'Measurement profile saved securely.');
    await loadAll();
  };

  const handleUploadReference = async (e: React.ChangeEvent<HTMLInputElement>, attachOrderId?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRef(true);
    try {
      const url = await uploadImageFile(file, {
        visibility: 'private',
        category: 'reference_design',
      });
      if (attachOrderId) {
        await addOrderReferenceImage(attachOrderId, url);
        showNotice(locale === 'te' ? 'డిజైన్ ఫోటో ఆర్డర్‌కు జత చేయబడింది.' : 'Reference photo attached to order.');
        await loadAll();
      } else {
        setSRefImages((prev) => [...prev, url]);
        showNotice(locale === 'te' ? 'డిజైన్ నమూనా ఫోటో అప్‌లోడ్ అయింది.' : 'Reference design image uploaded.');
      }
    } catch {
      showNotice(t.common.uploadFailed);
    } finally {
      setUploadingRef(false);
    }
  };

  const handleSubmitStitchingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sTailorId) {
      showNotice(locale === 'te' ? 'దయచేసి ధృవీకరించబడిన టైలర్‌ను ఎంచుకోండి.' : 'Please select a verified tailor.');
      return;
    }
    const chosenTailor = tailors.find((tlr) => tlr.id === sTailorId);
    const estPrice = chosenTailor?.starting_price_inr || '450.00';
    await createStitchingOrder({
      order_type: 'custom_stitching',
      garment_type: sGarmentType,
      tailor: sTailorId,
      measurement_profile: sMeasurementId || undefined,
      pickup_address: sAddressId || undefined,
      delivery_address: sAddressId || undefined,
      city: user?.city || 'Guntur',
      scheduled_pickup_slot: sSlot,
      customer_instructions: sInstructions,
      reference_image_urls: sRefImages,
      items: [{ item_title: sGarmentType, quantity: 1, unit_price_inr: estPrice }],
    });
    setSInstructions('');
    setSRefImages([]);
    showNotice(locale === 'te' ? 'కుట్టు అభ్యర్థన పంపబడింది! మీ టైలర్‌కు సమాచారం అందింది.' : 'Stitching request submitted! Your tailor has been notified.');
    setActiveTab('orders');
    await loadAll();
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aLine1.trim()) return;
    await createAddress({
      label: aLabel,
      recipient_name: user?.full_name || 'Customer',
      phone: user?.phone || '+919000000000',
      line1: aLine1,
      line2: '',
      landmark: '',
      area: aArea,
      city: user?.city || 'Guntur',
      state: 'Andhra Pradesh',
      pincode: aPincode,
      is_default: addresses.length === 0,
    });
    setALine1('');
    showNotice(locale === 'te' ? 'చిరునామా సేవ్ అయింది.' : 'Address saved.');
    await loadAll();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/auth/me/', {
      method: 'PATCH',
      body: JSON.stringify({ full_name: pName, city: pCity }),
      retries: 0,
    });
    await refreshUser();
    showNotice(locale === 'te' ? 'ప్రొఫైల్ నవీకరించబడింది.' : 'Profile updated.');
  };

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: t.dashboards.overview, icon: Home },
    { key: 'stitch', label: t.dashboards.newStitchingRequest, icon: Scissors },
    { key: 'orders', label: t.dashboards.myOrders, icon: ClipboardList, badgeCount: overview?.active_orders_count },
    { key: 'measurements', label: t.dashboards.myMeasurements, icon: Ruler, badgeCount: measurements.length },
    { key: 'addresses', label: t.dashboards.addresses, icon: MapPin },
    { key: 'bag', label: t.dashboards.wishlistAndBag, icon: ShoppingBag, badgeCount: bagItems.length },
    { key: 'notifications', label: t.dashboards.notifications, icon: Bell, badgeCount: overview?.unread_notifications_count },
    { key: 'profile', label: t.dashboards.profile, icon: User },
  ];

  return (
    <DashboardShell
      title={locale === 'te' ? 'కస్టమర్ డాష్‌బోర్డ్' : 'Customer Dashboard'}
      subtitle={locale === 'te' ? 'నా కొలతలు & ఆర్డర్లు' : 'Measurements, Orders & Boutique'}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      unreadNotifications={overview?.unread_notifications_count || 0}
    >
      {feedback && (
        <div role="status" className="mb-5 rounded-xl bg-emerald-100 text-emerald-900 px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard title={t.common.errorTitle} message={error} onRetry={loadAll} retryLabel={t.network.retry} />
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <Card className="p-6 bg-tejstitch-wine text-white border-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-tejstitch-rose font-semibold">
                    {locale === 'te' ? 'ప్రొఫైల్ పూర్తి' : 'Profile Completion'}: {overview?.profile_completion_percent ?? 0}%
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
                    {locale === 'te' ? `నమస్కారం, ${user?.full_name}` : `Welcome back, ${user?.full_name}`}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button className="bg-white text-tejstitch-wine hover:bg-tejstitch-cream" onClick={() => setActiveTab('stitch')}>
                    <Scissors className="w-4 h-4" />
                    {t.dashboards.newStitchingRequest}
                  </Button>
                  <Link href="/tailors">
                    <Button variant="outline" className="border-tejstitch-rose text-white bg-transparent hover:bg-tejstitch-burgundy">
                      {t.quickActions.findTailor}
                    </Button>
                  </Link>
                </div>
              </Card>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 bg-white">
                  <p className="text-xs text-stone-500">{locale === 'te' ? 'సక్రియ ఆర్డర్లు' : 'Active Stitching Orders'}</p>
                  <p className="text-3xl font-bold text-tejstitch-wine mt-1">{overview?.active_orders_count ?? 0}</p>
                </Card>
                <Card className="p-5 bg-white">
                  <p className="text-xs text-stone-500">{locale === 'te' ? 'డెలివరీకి సిద్ధం' : 'Ready to Deliver'}</p>
                  <p className="text-3xl font-bold text-emerald-700 mt-1">{overview?.ready_to_deliver_count ?? 0}</p>
                </Card>
                <Card className="p-5 bg-white">
                  <p className="text-xs text-stone-500">{t.dashboards.myMeasurements}</p>
                  <p className="text-3xl font-bold text-tejstitch-charcoal mt-1">{overview?.measurements_count ?? 0}</p>
                </Card>
                <Card className="p-5 bg-white">
                  <p className="text-xs text-stone-500">{t.dashboards.wishlistAndBag}</p>
                  <p className="text-3xl font-bold text-tejstitch-burgundy mt-1">
                    {bagItems.length} / {wishlistIds.length}
                  </p>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6 bg-white space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">{t.dashboards.myOrders}</h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('orders')}>
                      {locale === 'te' ? 'అన్నీ చూడండి' : 'View All'}
                    </Button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="text-sm text-stone-600">
                      {locale === 'te'
                        ? 'ఇంకా ఆర్డర్లు లేవు. "డ్రెస్ కుట్టించండి" తో ప్రారంభించండి!'
                        : 'No stitching orders yet. Start with “Stitch a Dress”!'}
                    </p>
                  ) : (
                    orders.slice(0, 3).map((ord) => (
                      <div key={ord.id} className="p-3.5 rounded-xl bg-tejstitch-cream flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-sm text-tejstitch-charcoal">
                            {ord.order_number} • {ord.garment_type || ord.items[0]?.item_title}
                          </p>
                          <p className="text-xs text-stone-500">{ord.tailor_name || ord.boutique_name || 'TEJSTITCH'}</p>
                        </div>
                        <Badge variant="wine">{translateOrderStatus(ord.status, locale)}</Badge>
                      </div>
                    ))
                  )}
                </Card>

                <Card className="p-6 bg-white space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">{t.dashboards.myMeasurements}</h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('measurements')}>
                      {locale === 'te' ? 'నిర్వహించండి' : 'Manage'}
                    </Button>
                  </div>
                  {measurements.length === 0 ? (
                    <p className="text-sm text-stone-600">
                      {locale === 'te'
                        ? 'మీ కోసం లేదా కుటుంబ సభ్యుల కోసం కొలతలను ఇక్కడ భద్రపరచండి.'
                        : 'Save measurements for yourself or family members.'}
                    </p>
                  ) : (
                    measurements.slice(0, 3).map((m) => (
                      <div key={m.id} className="p-3.5 rounded-xl bg-tejstitch-cream flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-tejstitch-charcoal">{m.profile_name}</p>
                          <p className="text-xs text-stone-500">
                            {m.garment_type} • {m.values.length} {locale === 'te' ? 'కొలతలు' : 'measurements'} ({m.unit})
                          </p>
                        </div>
                        <Badge variant="beige">{translateOrderStatus(m.capture_method, locale)}</Badge>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* CUSTOM STITCHING WIZARD */}
          {activeTab === 'stitch' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'కొత్త కుట్టు అభ్యర్థన' : 'Request Custom Stitching'}
                </h2>
                <p className="text-sm text-stone-600">
                  {locale === 'te'
                    ? 'వస్త్ర రకం, ధృవీకరించబడిన టైలర్, మీ కొలతలు మరియు డిజైన్ ఫోటోను ఎంచుకోండి.'
                    : 'Choose a garment type, verified tailor, saved measurements, and optional reference photo.'}
                </p>
              </div>

              <Card className="p-4 handloom-surface border-tejstitch-gold/40 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-tejstitch-charcoal">
                  <strong className="text-tejstitch-wine block">
                    {locale === 'te' ? 'బ్లౌజ్ & అవుట్‌ఫిట్ డిజైన్ స్టూడియో' : 'Prefer Visual Blouse / Outfit Selection?'}
                  </strong>
                  <span>
                    {locale === 'te'
                      ? 'నెక్, స్లీవ్, బ్యాక్ డిజైన్ మరియు మగ్గం వర్క్ దృశ్యమానంగా ఎంచుకోండి.'
                      : 'Choose necklines, sleeve lengths, back styles, embroidery & fabrics visually.'}
                  </span>
                </div>
                <Link href="/studios?tab=blouse">
                  <Button variant="secondary" size="sm" className="bg-white border-tejstitch-gold/50 text-tejstitch-wine">
                    {locale === 'te' ? 'స్టూడియో తెరవండి' : 'Launch Craft Studio'}
                  </Button>
                </Link>
              </Card>

              <Card className="p-6 bg-white">
                <form onSubmit={handleSubmitStitchingRequest} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="stitch-garment" className="block text-sm font-semibold">
                        {locale === 'te' ? 'వస్త్ర విభాగం' : 'Garment Category'}
                      </label>
                      <select
                        id="stitch-garment"
                        value={sGarmentType}
                        onChange={(e) => setSGarmentType(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {locale === 'te' && c.name_te ? c.name_te : c.name} (₹{c.base_starting_price_inr}+)
                          </option>
                        ))}
                        <option value="Saree Blouse">{locale === 'te' ? 'చీర బ్లౌజ్' : 'Saree Blouse'}</option>
                        <option value="Kurti & Salwar">{locale === 'te' ? 'కుర్తీ & సల్వార్' : 'Kurti & Salwar'}</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="stitch-tailor" className="block text-sm font-semibold">
                        {locale === 'te' ? 'ధృవీకరించబడిన టైలర్‌ను ఎంచుకోండి' : 'Select Verified Tailor'}
                      </label>
                      <select
                        id="stitch-tailor"
                        value={sTailorId}
                        onChange={(e) => setSTailorId(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        <option value="">{locale === 'te' ? 'టైలర్‌ను ఎంచుకోండి...' : 'Choose tailor...'}</option>
                        {tailors.map((tlr) => (
                          <option key={tlr.id} value={tlr.id}>
                            {(locale === 'te' && tlr.display_name_te ? tlr.display_name_te : tlr.display_name)} ({tlr.service_area}) — ₹{tlr.starting_price_inr}+
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="stitch-mp" className="block text-sm font-semibold">
                        {locale === 'te' ? 'భద్రపరిచిన కొలతలు' : 'Saved Measurement Profile'}
                      </label>
                      <select
                        id="stitch-mp"
                        value={sMeasurementId}
                        onChange={(e) => setSMeasurementId(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        <option value="">{locale === 'te' ? 'తర్వాత ఇస్తాను / శాంపిల్ డ్రెస్' : 'Provide later / Sample garment'}</option>
                        {measurements.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.profile_name} ({m.garment_type})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="stitch-addr" className="block text-sm font-semibold">
                        {locale === 'te' ? 'పికప్ & డెలివరీ చిరునామా' : 'Pickup & Delivery Address'}
                      </label>
                      <select
                        id="stitch-addr"
                        value={sAddressId}
                        onChange={(e) => setSAddressId(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        <option value="">{locale === 'te' ? 'చిరునామా ఎంచుకోండి...' : 'Select saved address...'}</option>
                        {addresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}: {a.line1}, {a.city}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <Input
                    label={locale === 'te' ? 'అనుకూల పికప్ / ట్రయల్ సమయం' : 'Preferred Pickup / Trial Slot'}
                    value={sSlot}
                    onChange={(e) => setSSlot(e.target.value)}
                  />

                  <div className="space-y-1.5">
                    <label htmlFor="stitch-notes" className="block text-sm font-semibold">
                      {locale === 'te' ? 'డిజైన్ & నెక్ / చేతుల వివరాలు' : 'Design & Neck/Sleeve Instructions'}
                    </label>
                    <textarea
                      id="stitch-notes"
                      rows={3}
                      value={sInstructions}
                      onChange={(e) => setSInstructions(e.target.value)}
                      placeholder={locale === 'te' ? 'ఉదా: బోట్ నెక్ ముందు, వెనుక డీప్ U, 10 అంగుళాల మోచేయి స్లీవ్స్...' : 'E.g. Boat neck front, deep U back with tassels, 10-inch elbow sleeves...'}
                      className="w-full rounded-xl border border-tejstitch-beige p-3 text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold">
                      {locale === 'te' ? 'నమూనా డిజైన్ ఫోటో (ఐచ్ఛికం • ప్రైవేట్)' : 'Reference Design Photo (Optional • Private)'}
                    </label>
                    <label className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-tejstitch-wine text-tejstitch-wine text-sm font-semibold cursor-pointer hover:bg-tejstitch-cream">
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploadingRef
                          ? locale === 'te' ? 'అప్‌లోడ్ అవుతోంది...' : 'Uploading...'
                          : locale === 'te' ? 'ఫోటో అప్‌లోడ్ చేయండి (JPEG/PNG/WEBP)' : 'Upload Image (JPEG/PNG/WEBP)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleUploadReference(e)}
                      />
                    </label>
                    {sRefImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {sRefImages.map((u, idx) => (
                          <PrivateMediaImage key={idx} src={u} alt="Reference" className="h-16 w-16 rounded-xl object-cover border" />
                        ))}
                      </div>
                    )}
                  </div>

                  <Button type="submit" size="lg">
                    <Scissors className="w-5 h-5" />
                    {locale === 'te' ? 'కుట్టు అభ్యర్థన పంపండి' : 'Submit Stitching Request'}
                  </Button>
                </form>
              </Card>
            </div>
          )}

          {/* MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.dashboards.myOrders}</h2>
              {orders.length === 0 ? (
                <EmptyStateCard
                  title={locale === 'te' ? 'ఇంకా ఆర్డర్లు లేవు' : 'No stitching orders yet'}
                  body={locale === 'te' ? 'కొటేషన్లు మరియు ఆర్డర్ స్థితిని ఇక్కడ ట్రాక్ చేయడానికి కస్టమ్ కుట్టు అభ్యర్థనను పంపండి.' : 'Place a custom stitching request to track quotations and progress here.'}
                  actionLabel={t.dashboards.newStitchingRequest}
                  onAction={() => setActiveTab('stitch')}
                />
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <Card key={ord.id} className="p-6 bg-white space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-editorial text-xl font-bold text-tejstitch-wine">{ord.order_number}</span>
                            <Badge variant="wine">{translateOrderStatus(ord.status, locale)}</Badge>
                          </div>
                          <p className="text-sm text-stone-600 mt-1">
                            {ord.garment_type || ord.items[0]?.item_title} • {locale === 'te' ? 'టైలర్ / బొటిక్' : 'Tailor'}:{' '}
                            {ord.tailor_name || ord.boutique_name || (locale === 'te' ? 'కేటాయించబడింది' : 'Assigned')}
                          </p>
                          {ord.measurement_profile_summary && (
                            <p className="text-xs text-stone-500 mt-0.5">
                              {locale === 'te' ? 'కొలతలు' : 'Measurements'}: {ord.measurement_profile_summary.profile_name} ({ord.measurement_profile_summary.garment_type})
                            </p>
                          )}
                          {ord.items?.[0]?.customization_spec &&
                            Object.keys(ord.items[0].customization_spec).length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {Object.entries(ord.items[0].customization_spec)
                                  .filter(([k, val]) => k !== 'studio' && k !== 'inline_measurements' && k !== 'color_hex' && val)
                                  .map(([k, val]) => {
                                    const label =
                                      t.blouseStudio.specLabels[k as keyof typeof t.blouseStudio.specLabels] ||
                                      k.replace(/_/g, ' ');
                                    return (
                                      <Badge key={k} variant="gold">
                                        {label}: {String(val)}
                                      </Badge>
                                    );
                                  })}
                              </div>
                            )}
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-tejstitch-charcoal">₹{ord.quoted_amount_inr || ord.total_inr}</p>
                          {ord.estimated_due_date && (
                            <p className="text-xs text-stone-500">
                              {locale === 'te' ? 'అంచనా తేదీ' : 'Est. Due'}: {ord.estimated_due_date}
                            </p>
                          )}
                        </div>
                      </div>

                      {ord.status === 'quotation_sent' && ord.quoted_amount_inr && (
                        <div className="rounded-xl bg-tejstitch-cream border border-tejstitch-rose p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-sm text-tejstitch-wine">
                              {locale === 'te' ? 'టైలర్ కొటేషన్' : 'Tailor Quotation'}: ₹{ord.quoted_amount_inr}
                            </p>
                            {ord.quotation_notes && <p className="text-xs text-stone-600">{ord.quotation_notes}</p>}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  title: locale === 'te' ? 'కొటేషన్ ఆమోదించాలా?' : 'Approve Quotation?',
                                  description: locale === 'te'
                                    ? `${ord.order_number} ఆర్డర్ కోసం ₹${ord.quoted_amount_inr} ధృవీకరించాలా?`
                                    : `Confirm ₹${ord.quoted_amount_inr} for order ${ord.order_number}?`,
                                  onConfirm: async () => {
                                    await respondToQuotation(ord.id, 'approve');
                                    setConfirmAction(null);
                                    showNotice(locale === 'te' ? 'కొటేషన్ ఆమోదించబడింది.' : 'Quotation approved.');
                                    await loadAll();
                                  },
                                })
                              }
                            >
                              {locale === 'te' ? `₹${ord.quoted_amount_inr} ఆమోదించండి` : `Approve ₹${ord.quoted_amount_inr}`}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setConfirmAction({
                                  title: locale === 'te' ? 'కొటేషన్ తిరస్కరించాలా?' : 'Decline Quotation?',
                                  description: locale === 'te'
                                    ? `${ord.order_number} ఆర్డర్ కొటేషన్‌ను తిరస్కరించి రద్దు చేయాలా?`
                                    : `Decline quotation and cancel order ${ord.order_number}?`,
                                  onConfirm: async () => {
                                    await respondToQuotation(ord.id, 'reject');
                                    setConfirmAction(null);
                                    showNotice(locale === 'te' ? 'కొటేషన్ తిరస్కరించబడింది.' : 'Quotation declined.');
                                    await loadAll();
                                  },
                                })
                              }
                            >
                              {locale === 'te' ? 'తిరస్కరించండి' : 'Decline'}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Timeline */}
                      {ord.status_history.length > 0 && (
                        <div className="border-t border-tejstitch-beige pt-3 flex flex-wrap gap-2">
                          {ord.status_history.map((h) => (
                            <span key={h.id} className="text-xs rounded-lg bg-stone-100 px-2.5 py-1 text-stone-700">
                              {translateOrderStatus(h.to_status, locale)} • {formatDateLocalized(h.created_at, locale)}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {['placed', 'requested', 'quotation_sent', 'customer_approved', 'accepted', 'pending_payment', 'payment_failed'].includes(ord.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setConfirmAction({
                                title: locale === 'te' ? 'ఆర్డర్ రద్దు చేయాలా?' : 'Cancel Order?',
                                description: locale === 'te' ? `${ord.order_number} ఆర్డర్‌ను రద్దు చేయాలా?` : `Cancel order ${ord.order_number}?`,
                                onConfirm: async () => {
                                  await transitionOrderStatus(ord.id, 'cancelled', 'Cancelled by customer');
                                  setConfirmAction(null);
                                  showNotice(locale === 'te' ? 'ఆర్డర్ రద్దు చేయబడింది.' : 'Order cancelled.');
                                  await loadAll();
                                },
                              })
                            }
                          >
                            {locale === 'te' ? 'ఆర్డర్ రద్దు చేయండి' : 'Cancel Order'}
                          </Button>
                        )}
                        {['pending_payment', 'payment_failed'].includes(ord.status) && (
                          <Button
                            size="sm"
                            onClick={async () => {
                              const res = await initiateOrderPayment(ord.id);
                              showNotice(
                                res.integration_mode === 'unconfigured'
                                  ? locale === 'te'
                                    ? 'ఆన్‌లైన్ చెల్లింపు ప్రస్తుతం సిద్ధంగా లేదు. ఆర్డర్ నిర్ధారణ తర్వాత నేరుగా చెల్లించవచ్చు.'
                                    : res.note || 'Online checkout is not enabled in this environment yet.'
                                  : locale === 'te'
                                    ? `చెల్లింపు సిద్ధమైంది (${res.checkout?.razorpay_order_id}) — చెక్అవుట్ తెరవండి.`
                                    : `Payment order ${res.checkout?.razorpay_order_id} ready — open Checkout.`
                              );
                            }}
                          >
                            {locale === 'te' ? 'చెల్లింపు మళ్లీ ప్రయత్నించండి' : 'Retry Payment Check'}
                          </Button>
                        )}
                        {ord.payments?.some((p) => p.status === 'paid') && (!ord.refunds || ord.refunds.length === 0) && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setConfirmAction({
                                title: locale === 'te' ? 'రీఫండ్ అభ్యర్థించాలా?' : 'Request Refund?',
                                description: locale === 'te'
                                  ? `${ord.order_number} ఆర్డర్ (₹${ord.total_inr}) కోసం రీఫండ్ అభ్యర్థన పంపాలా?`
                                  : `Submit a refund request for order ${ord.order_number} (₹${ord.total_inr})?`,
                                onConfirm: async () => {
                                  await requestOrderRefund(ord.id, 'Customer requested refund from dashboard');
                                  setConfirmAction(null);
                                  showNotice(locale === 'te' ? 'రీఫండ్ అభ్యర్థన సమీక్ష కోసం పంపబడింది.' : 'Refund request submitted for admin review.');
                                  await loadAll();
                                },
                              })
                            }
                          >
                            {locale === 'te' ? 'రీఫండ్ కోరండి' : 'Request Refund'}
                          </Button>
                        )}
                        {ord.status === 'delivered' && (
                          <Button
                            size="sm"
                            onClick={async () => {
                              await transitionOrderStatus(ord.id, 'completed', 'Customer confirmed delivery');
                              showNotice(locale === 'te' ? 'ఆర్డర్ పూర్తయినట్లు గుర్తించబడింది!' : 'Order marked completed!');
                              await loadAll();
                            }}
                          >
                            {locale === 'te' ? 'డెలివరీ అందినట్లు నిర్ధారించండి' : 'Confirm Delivery Received'}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY MEASUREMENTS */}
          {activeTab === 'measurements' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.dashboards.myMeasurements}</h2>
                <p className="text-sm text-stone-600">
                  {locale === 'te'
                    ? 'మీకు మరియు మీ టైలర్‌కు మాత్రమే కనిపిస్తాయి. మీ, అమ్మ లేదా కుటుంబ సభ్యుల కొలతలను సేవ్ చేయండి.'
                    : 'Private to you and assigned tailors only. Save profiles for yourself, Mother, Sister, or family.'}
                </p>
              </div>

              {/* Simple Guided Measurement Instructions */}
              <Card className="p-4 bg-white border border-tejstitch-rose/60 space-y-2">
                <p className="text-sm font-bold text-tejstitch-wine flex items-center gap-2">
                  <Ruler className="w-4 h-4" />
                  {locale === 'te' ? 'కొలతలు ఎలా తీసుకోవాలి (సులభమైన గైడ్)' : 'Quick Guide: How to Measure at Home'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-stone-600">
                  <div className="rounded-xl bg-tejstitch-cream p-2.5">
                    <strong>{locale === 'te' ? '1. ఛాతీ & నడుము' : '1. Bust & Waist'}</strong>:{' '}
                    {locale === 'te'
                      ? 'టేప్‌ను మరీ బిగుతుగా కాకుండా సమాంతరంగా పట్టుకుని కొలవండి.'
                      : 'Wrap tape comfortably flat around the fullest bust & natural waist.'}
                  </div>
                  <div className="rounded-xl bg-tejstitch-cream p-2.5">
                    <strong>{locale === 'te' ? '2. భుజం & చేతులు' : '2. Shoulder & Sleeve'}</strong>:{' '}
                    {locale === 'te'
                      ? 'వెనుక భాగంలో ఒక భుజం నుండి మరొక భుజం వరకు కొలవండి.'
                      : 'Measure across upper back bone-to-bone, and down arm for sleeve.'}
                  </div>
                  <div className="rounded-xl bg-tejstitch-cream p-2.5">
                    <strong>{locale === 'te' ? '3. పొడవు / శాంపిల్' : '3. Length / Sample Garment'}</strong>:{' '}
                    {locale === 'te'
                      ? 'టేప్ లేకుంటే బాగా సరిపోయే పాత బ్లౌజ్ / కుర్తీని పికప్‌లో ఇవ్వవచ్చు.'
                      : 'Prefer not to measure? Pick "Sample Garment" and hand over a well-fitting outfit.'}
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card className="lg:col-span-5 p-6 bg-white space-y-4">
                  <h3 className="font-editorial text-xl font-bold text-tejstitch-charcoal">
                    {locale === 'te' ? 'కొత్త కొలత ప్రొఫైల్ జోడించండి' : 'Add Measurement Profile'}
                  </h3>
                  <form onSubmit={handleSaveMeasurement} className="space-y-3.5">
                    <Input
                      label={locale === 'te' ? 'ప్రొఫైల్ పేరు (ఉదా: నా బ్లౌజ్, అమ్మ, చెల్లి)' : 'Profile Name (e.g. My Blouse Fit, Mother, Sister)'}
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1">{locale === 'te' ? 'వస్త్ర రకం' : 'Garment'}</label>
                        <select
                          value={mGarment}
                          onChange={(e) => setMGarment(e.target.value as 'Blouse' | 'Kurti' | 'Lehenga')}
                          className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                        >
                          <option value="Blouse">{locale === 'te' ? 'బ్లౌజ్' : 'Blouse'}</option>
                          <option value="Kurti">{locale === 'te' ? 'కుర్తీ' : 'Kurti'}</option>
                          <option value="Lehenga">{locale === 'te' ? 'లెహంగా' : 'Lehenga'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1">{locale === 'te' ? 'కొలత యూనిట్' : 'Unit'}</label>
                        <select
                          value={mUnit}
                          onChange={(e) => setMUnit(e.target.value as 'inches' | 'cm')}
                          className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                        >
                          <option value="inches">{locale === 'te' ? 'అంగుళాలు (Inches)' : 'Inches'}</option>
                          <option value="cm">{locale === 'te' ? 'సెంటీమీటర్లు (cm)' : 'Centimeters (cm)'}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-1">{locale === 'te' ? 'ఎలా కొలిచారు?' : 'How measured?'}</label>
                      <select
                        value={mMethod}
                        onChange={(e) => setMMethod(e.target.value as 'self' | 'sample_garment' | 'home_assisted')}
                        className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        <option value="self">{locale === 'te' ? 'స్వయంగా కొలిచినది (టేప్)' : 'Self Measured (Tape)'}</option>
                        <option value="sample_garment">{locale === 'te' ? 'శాంపిల్ డ్రెస్ నుండి' : 'Measured from Sample Garment'}</option>
                        <option value="home_assisted">{locale === 'te' ? 'ఇంటి వద్ద కొలత సహాయం' : 'Home Measurement Assistance'}</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {(GARMENT_TEMPLATES[mGarment] || []).map((f) => (
                        <Input
                          key={f.key}
                          label={`${locale === 'te' ? f.te : f.en} (${mUnit === 'inches' && locale === 'te' ? 'అం.' : mUnit})`}
                          type="number"
                          step="0.25"
                          placeholder={locale === 'te' ? 'ఉదా: 34.5' : 'e.g. 34.5'}
                          value={mValues[f.key] || ''}
                          onChange={(e) => setMValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        />
                      ))}
                    </div>

                    <Input
                      label={locale === 'te' ? 'ఫిట్ సూచనలు (ఐచ్ఛికం)' : 'Fit Notes (Optional)'}
                      value={mNotes}
                      onChange={(e) => setMNotes(e.target.value)}
                    />
                    <Button type="submit" className="w-full">
                      <Plus className="w-4 h-4" />
                      {locale === 'te' ? 'కొలత ప్రొఫైల్ సేవ్ చేయండి' : 'Save Measurement Profile'}
                    </Button>
                  </form>
                </Card>

                <div className="lg:col-span-7 space-y-4">
                  <Card className="p-5 bg-tejstitch-beige/45 border-tejstitch-rose/40 space-y-2">
                    <h3 className="font-bold text-sm text-tejstitch-wine">
                      {locale === 'te' ? 'కొలతల సూచనలు' : 'Measurement Guide'}
                    </h3>
                    <ul className="text-xs text-stone-700 space-y-1 list-disc pl-4">
                      <li>
                        {locale === 'te'
                          ? 'ఛాతీ చుట్టూ టేప్‌ను మరీ బిగుతుగా కాకుండా సమాంతరంగా పట్టుకుని కొలవండి.'
                          : 'Keep measuring tape snug but not tight around the fullest part of bust/chest.'}
                      </li>
                      <li>
                        {locale === 'te'
                          ? 'వెనుక భాగంలో ఎడమ భుజం నుండి కుడి భుజం అంచు వరకు వెడల్పును కొలవండి.'
                          : 'Measure shoulder width from left shoulder bone edge to right edge across the back.'}
                      </li>
                      <li>
                        {locale === 'te'
                          ? 'ఖచ్చితంగా తెలియకపోతే "శాంపిల్ డ్రెస్" లేదా గుంటూరులో ఇంటి వద్ద కొలత సహాయాన్ని ఎంచుకోండి.'
                          : 'Not sure? Choose "Sample Garment" or request home assistance in Guntur.'}
                      </li>
                    </ul>
                  </Card>

                  {measurements.map((m) => (
                    <Card key={m.id} className="p-5 bg-white space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-editorial text-lg font-bold text-tejstitch-charcoal">{m.profile_name}</h3>
                          <p className="text-xs text-stone-500">
                            {m.garment_type} • {m.unit} • {translateOrderStatus(m.capture_method, locale)}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`${t.common.delete} ${m.profile_name}`}
                          onClick={async () => {
                            await deleteMeasurementProfile(m.id);
                            showNotice(locale === 'te' ? 'కొలత ప్రొఫైల్ తొలగించబడింది.' : 'Measurement profile deleted.');
                            await loadAll();
                          }}
                          className="p-2 text-stone-400 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {m.values.map((v) => (
                          <div key={v.metric_key} className="rounded-xl bg-tejstitch-cream p-2.5 text-xs">
                            <span className="text-stone-500 block">{locale === 'te' && v.label_te ? v.label_te : v.label_en}</span>
                            <span className="font-bold text-sm text-tejstitch-wine">
                              {v.value} {m.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'కొత్త చిరునామా జోడించండి' : 'Add Address'}
                </h2>
                <form onSubmit={handleAddAddress} className="space-y-3">
                  <Input label={locale === 'te' ? 'పేరు (ఇల్లు, ఆఫీసు)' : 'Label (Home, Work)'} value={aLabel} onChange={(e) => setALabel(e.target.value)} />
                  <Input
                    label={locale === 'te' ? 'వీధి / ఇంటి నంబర్' : 'Street / Door No.'}
                    value={aLine1}
                    onChange={(e) => setALine1(e.target.value)}
                    placeholder={locale === 'te' ? '4/12 బ్రాడీపేట' : '4/12 Brodipet'}
                  />
                  <Input label={locale === 'te' ? 'ప్రాంతం / కాలనీ' : 'Area / Locality'} value={aArea} onChange={(e) => setAArea(e.target.value)} />
                  <Input label={locale === 'te' ? 'పిన్‌కోడ్' : 'Pincode'} value={aPincode} onChange={(e) => setAPincode(e.target.value)} />
                  <Button type="submit" className="w-full">
                    {locale === 'te' ? 'చిరునామా సేవ్ చేయండి' : 'Save Address'}
                  </Button>
                </form>
              </Card>
              <div className="lg:col-span-7 space-y-3">
                {addresses.map((a) => (
                  <Card key={a.id} className="p-5 bg-white flex items-center justify-between">
                    <div>
                      <Badge variant="beige">{a.label}</Badge>
                      <p className="font-semibold text-sm mt-1">{a.line1}, {a.area}</p>
                      <p className="text-xs text-stone-500">{a.city}, {a.state} - {a.pincode}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={t.common.delete}
                      onClick={async () => {
                        await deleteAddress(a.id);
                        await loadAll();
                      }}
                      className="p-2 text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* BAG & WISHLIST */}
          {activeTab === 'bag' && (
            <div className="space-y-5">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">{t.dashboards.wishlistAndBag}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 bg-white space-y-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-tejstitch-wine" />
                    {locale === 'te' ? 'షాపింగ్ బ్యాగ్' : 'Shopping Bag'} ({bagItems.length})
                  </h3>
                  <p className="text-sm text-stone-600">
                    {locale === 'te' ? 'సబ్‌టోటల్' : 'Subtotal'}: ₹{bagSubtotal.toFixed(0)}
                  </p>
                  <div className="flex gap-2">
                    <Link href="/checkout">
                      <Button variant="primary">{locale === 'te' ? 'చెక్అవుట్‌కు వెళ్లండి' : 'Proceed to Checkout'}</Button>
                    </Link>
                    <Link href="/boutique">
                      <Button variant="outline">{locale === 'te' ? 'బొటిక్ చూడండి' : 'Browse Boutique'}</Button>
                    </Link>
                  </div>
                </Card>
                <Card className="p-6 bg-white space-y-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Heart className="w-5 h-5 text-tejstitch-wine" />
                    {locale === 'te' ? 'ఇష్టపడినవి' : 'Saved Wishlist'} ({wishlistIds.length})
                  </h3>
                  <Link href="/boutique?wishlist=1">
                    <Button variant="secondary">{locale === 'te' ? 'విష్‌లిస్ట్ చూడండి' : 'View Wishlist'}</Button>
                  </Link>
                </Card>
              </div>
              <Card className="p-6 bg-white space-y-3">
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'చెల్లింపు & రీఫండ్ చరిత్ర' : 'Payment & Refund History'} ({payments.length} / {refunds.length})
                </h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-stone-500">
                    {locale === 'te' ? 'ఇంకా చెల్లింపు లావాదేవీలు లేవు.' : 'No payment transactions recorded yet.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {payments.map((p) => (
                      <div key={p.id} className="p-3 rounded-xl bg-tejstitch-cream flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-tejstitch-wine">{p.order_number}</span>
                        <span>{p.provider}</span>
                        <span>₹{p.amount_inr}</span>
                        <Badge variant={p.status === 'paid' ? 'success' : 'neutral'}>{translateOrderStatus(p.status, locale)}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === 'notifications' && <NotificationsPanel />}

          {/* PROFILE & HELP */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 bg-white space-y-4">
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">{t.dashboards.profile}</h2>
                  <form onSubmit={handleSaveProfile} className="space-y-3">
                    <Input label={locale === 'te' ? 'పూర్తి పేరు' : 'Full Name'} value={pName} onChange={(e) => setPName(e.target.value)} />
                    <Input label={locale === 'te' ? 'నగరం' : 'City'} value={pCity} onChange={(e) => setPCity(e.target.value)} />
                    <Button type="submit">{locale === 'te' ? 'ప్రొఫైల్ అప్‌డేట్ చేయండి' : 'Update Profile'}</Button>
                  </form>
                </Card>
                <Card className="p-6 bg-white space-y-3">
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-wine flex items-center gap-2">
                    <HelpCircle className="w-5 h-5" />
                    {t.dashboards.help}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {locale === 'te'
                      ? 'గుంటూరులో కొలతలు లేదా ఆర్డర్ గురించి సహాయం కావాలా?'
                      : 'Need help with measurements or an order in Guntur?'}
                  </p>
                  <Link href="/contact">
                    <Button variant="outline">{t.tailorDashboard.openSupportDesk}</Button>
                  </Link>
                </Card>
              </div>
              <NotificationConsentCard />
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        onConfirm={() => confirmAction?.onConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </DashboardShell>
  );
}

export default function CustomerDashboardPage() {
  return (
    <RoleGuard allowedRole="customer">
      <CustomerDashboardInner />
    </RoleGuard>
  );
}
