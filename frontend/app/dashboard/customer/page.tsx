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
import { useI18n } from '@/lib/i18n';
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
    { key: 'bust', en: 'Bust / Chest', te: 'ఛాతీ చుట్టుకొలత' },
    { key: 'waist', en: 'Waist', te: 'నడుము' },
    { key: 'shoulder', en: 'Shoulder Width', te: 'భుజం వెడల్పు' },
    { key: 'sleeve_length', en: 'Sleeve Length', te: 'చేతుల పొడవు' },
    { key: 'garment_length', en: 'Blouse Length', te: 'బ్లౌజ్ పొడవు' },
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
      setError('Could not load customer dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [sTailorId, sMeasurementId, sAddressId]);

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
      showNotice('Enter at least one positive measurement value.');
      return;
    }
    await createMeasurementProfile({
      profile_name: mName.trim() || 'My Fit',
      garment_type: mGarment,
      unit: mUnit,
      capture_method: mMethod,
      is_default: measurements.length === 0,
      notes: mNotes,
      values: parsedValues,
    });
    setMValues({});
    setMNotes('');
    showNotice('Measurement profile saved securely.');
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
        showNotice('Reference photo attached to order.');
        await loadAll();
      } else {
        setSRefImages((prev) => [...prev, url]);
        showNotice('Reference design image uploaded.');
      }
    } catch {
      showNotice('Upload failed. Use JPEG, PNG, or WEBP under 5 MB.');
    } finally {
      setUploadingRef(false);
    }
  };

  const handleSubmitStitchingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sTailorId) {
      showNotice('Please select a verified tailor.');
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
    showNotice('Stitching request submitted! Your tailor has been notified.');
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
    showNotice('Address saved.');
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
    showNotice('Profile updated.');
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
        <ErrorStateCard title="Dashboard Error" message={error} onRetry={loadAll} retryLabel={t.network.retry} />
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
                        <Badge variant="wine">{ord.status.replace(/_/g, ' ')}</Badge>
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
                            {m.garment_type} • {m.values.length} measurements ({m.unit})
                          </p>
                        </div>
                        <Badge variant="beige">{m.capture_method}</Badge>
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
                  title="No stitching orders yet"
                  body="Place a custom stitching request to track quotations and progress here."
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
                            <Badge variant="wine">{ord.status.replace(/_/g, ' ')}</Badge>
                          </div>
                          <p className="text-sm text-stone-600 mt-1">
                            {ord.garment_type || ord.items[0]?.item_title} • Tailor: {ord.tailor_name || ord.boutique_name || 'Assigned'}
                          </p>
                          {ord.measurement_profile_summary && (
                            <p className="text-xs text-stone-500 mt-0.5">
                              Measurements: {ord.measurement_profile_summary.profile_name} ({ord.measurement_profile_summary.garment_type})
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-tejstitch-charcoal">₹{ord.quoted_amount_inr || ord.total_inr}</p>
                          {ord.estimated_due_date && (
                            <p className="text-xs text-stone-500">Est. Due: {ord.estimated_due_date}</p>
                          )}
                        </div>
                      </div>

                      {ord.status === 'quotation_sent' && ord.quoted_amount_inr && (
                        <div className="rounded-xl bg-tejstitch-cream border border-tejstitch-rose p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-sm text-tejstitch-wine">
                              Tailor Quotation: ₹{ord.quoted_amount_inr}
                            </p>
                            {ord.quotation_notes && <p className="text-xs text-stone-600">{ord.quotation_notes}</p>}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  title: 'Approve Quotation?',
                                  description: `Confirm ₹${ord.quoted_amount_inr} for order ${ord.order_number}?`,
                                  onConfirm: async () => {
                                    await respondToQuotation(ord.id, 'approve');
                                    setConfirmAction(null);
                                    showNotice('Quotation approved!');
                                    await loadAll();
                                  },
                                })
                              }
                            >
                              Approve ₹{ord.quoted_amount_inr}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setConfirmAction({
                                  title: 'Decline Quotation?',
                                  description: `Decline quotation and cancel order ${ord.order_number}?`,
                                  onConfirm: async () => {
                                    await respondToQuotation(ord.id, 'reject');
                                    setConfirmAction(null);
                                    showNotice('Quotation declined.');
                                    await loadAll();
                                  },
                                })
                              }
                            >
                              Decline
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Timeline */}
                      {ord.status_history.length > 0 && (
                        <div className="border-t border-tejstitch-beige pt-3 flex flex-wrap gap-2">
                          {ord.status_history.map((h) => (
                            <span key={h.id} className="text-xs rounded-lg bg-stone-100 px-2.5 py-1 text-stone-700">
                              {h.to_status.replace(/_/g, ' ')} • {new Date(h.created_at).toLocaleDateString()}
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
                                title: 'Cancel Order?',
                                description: `Cancel order ${ord.order_number}?`,
                                onConfirm: async () => {
                                  await transitionOrderStatus(ord.id, 'cancelled', 'Cancelled by customer');
                                  setConfirmAction(null);
                                  showNotice('Order cancelled.');
                                  await loadAll();
                                },
                              })
                            }
                          >
                            Cancel Order
                          </Button>
                        )}
                        {['pending_payment', 'payment_failed'].includes(ord.status) && (
                          <Button
                            size="sm"
                            onClick={async () => {
                              const res = await initiateOrderPayment(ord.id);
                              showNotice(
                                res.integration_mode === 'unconfigured'
                                  ? res.note || 'Razorpay test keys not configured on Django.'
                                  : `Payment order ${res.checkout?.razorpay_order_id} ready — open Checkout.`
                              );
                            }}
                          >
                            Retry Payment Check
                          </Button>
                        )}
                        {ord.payments?.some((p) => p.status === 'paid') && (!ord.refunds || ord.refunds.length === 0) && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Request Refund?',
                                description: `Submit a refund request for order ${ord.order_number} (₹${ord.total_inr})?`,
                                onConfirm: async () => {
                                  await requestOrderRefund(ord.id, 'Customer requested refund from dashboard');
                                  setConfirmAction(null);
                                  showNotice('Refund request submitted for admin review.');
                                  await loadAll();
                                },
                              })
                            }
                          >
                            Request Refund
                          </Button>
                        )}
                        {ord.status === 'delivered' && (
                          <Button
                            size="sm"
                            onClick={async () => {
                              await transitionOrderStatus(ord.id, 'completed', 'Customer confirmed delivery');
                              showNotice('Order marked completed!');
                              await loadAll();
                            }}
                          >
                            Confirm Delivery Received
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
                  <h3 className="font-editorial text-xl font-bold text-tejstitch-charcoal">Add Measurement Profile</h3>
                  <form onSubmit={handleSaveMeasurement} className="space-y-3.5">
                    <Input
                      label="Profile Name (e.g. My Blouse Fit, Mother, Sister)"
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1">Garment</label>
                        <select
                          value={mGarment}
                          onChange={(e) => setMGarment(e.target.value as 'Blouse' | 'Kurti' | 'Lehenga')}
                          className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                        >
                          <option value="Blouse">Blouse</option>
                          <option value="Kurti">Kurti</option>
                          <option value="Lehenga">Lehenga</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1">Unit</label>
                        <select
                          value={mUnit}
                          onChange={(e) => setMUnit(e.target.value as 'inches' | 'cm')}
                          className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                        >
                          <option value="inches">Inches</option>
                          <option value="cm">Centimeters (cm)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-1">How measured?</label>
                      <select
                        value={mMethod}
                        onChange={(e) => setMMethod(e.target.value as 'self' | 'sample_garment' | 'home_assisted')}
                        className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                      >
                        <option value="self">Self Measured (Tape)</option>
                        <option value="sample_garment">Measured from Sample Garment</option>
                        <option value="home_assisted">Home Measurement Assistance</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {(GARMENT_TEMPLATES[mGarment] || []).map((f) => (
                        <Input
                          key={f.key}
                          label={`${locale === 'te' ? f.te : f.en} (${mUnit})`}
                          type="number"
                          step="0.25"
                          placeholder="e.g. 34.5"
                          value={mValues[f.key] || ''}
                          onChange={(e) => setMValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        />
                      ))}
                    </div>

                    <Input label="Fit Notes (Optional)" value={mNotes} onChange={(e) => setMNotes(e.target.value)} />
                    <Button type="submit" className="w-full">
                      <Plus className="w-4 h-4" />
                      Save Measurement Profile
                    </Button>
                  </form>
                </Card>

                <div className="lg:col-span-7 space-y-4">
                  <Card className="p-5 bg-tejstitch-beige/45 border-tejstitch-rose/40 space-y-2">
                    <h3 className="font-bold text-sm text-tejstitch-wine">Measurement Guide (కొలతల సూచనలు)</h3>
                    <ul className="text-xs text-stone-700 space-y-1 list-disc pl-4">
                      <li>Keep measuring tape snug but not tight around the fullest part of bust/chest.</li>
                      <li>Measure shoulder width from left shoulder bone edge to right edge across the back.</li>
                      <li>Not sure? Choose &ldquo;Sample Garment&rdquo; or request home assistance in Guntur.</li>
                    </ul>
                  </Card>

                  {measurements.map((m) => (
                    <Card key={m.id} className="p-5 bg-white space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-editorial text-lg font-bold text-tejstitch-charcoal">{m.profile_name}</h3>
                          <p className="text-xs text-stone-500">
                            {m.garment_type} • {m.unit} • {m.capture_method}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete ${m.profile_name}`}
                          onClick={async () => {
                            await deleteMeasurementProfile(m.id);
                            showNotice('Measurement profile deleted.');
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
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">Add Address</h2>
                <form onSubmit={handleAddAddress} className="space-y-3">
                  <Input label="Label (Home, Work)" value={aLabel} onChange={(e) => setALabel(e.target.value)} />
                  <Input label="Street / Door No." value={aLine1} onChange={(e) => setALine1(e.target.value)} placeholder="4/12 Brodipet" />
                  <Input label="Area / Locality" value={aArea} onChange={(e) => setAArea(e.target.value)} />
                  <Input label="Pincode" value={aPincode} onChange={(e) => setAPincode(e.target.value)} />
                  <Button type="submit" className="w-full">Save Address</Button>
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
                    Shopping Bag ({bagItems.length})
                  </h3>
                  <p className="text-sm text-stone-600">Subtotal: ₹{bagSubtotal.toFixed(0)}</p>
                  <div className="flex gap-2">
                    <Link href="/checkout">
                      <Button variant="primary">Proceed to Checkout</Button>
                    </Link>
                    <Link href="/boutique">
                      <Button variant="outline">Browse Boutique</Button>
                    </Link>
                  </div>
                </Card>
                <Card className="p-6 bg-white space-y-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Heart className="w-5 h-5 text-tejstitch-wine" />
                    Saved Wishlist ({wishlistIds.length})
                  </h3>
                  <Link href="/boutique?wishlist=1">
                    <Button variant="secondary">View Wishlist</Button>
                  </Link>
                </Card>
              </div>
              <Card className="p-6 bg-white space-y-3">
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  Payment & Refund History ({payments.length} / {refunds.length})
                </h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-stone-500">No payment transactions recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {payments.map((p) => (
                      <div key={p.id} className="p-3 rounded-xl bg-tejstitch-cream flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-tejstitch-wine">{p.order_number}</span>
                        <span>{p.provider}</span>
                        <span>₹{p.amount_inr}</span>
                        <Badge variant={p.status === 'paid' ? 'success' : 'neutral'}>{p.status}</Badge>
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
                    <Input label="Full Name" value={pName} onChange={(e) => setPName(e.target.value)} />
                    <Input label="City" value={pCity} onChange={(e) => setPCity(e.target.value)} />
                    <Button type="submit">Update Profile</Button>
                  </form>
                </Card>
                <Card className="p-6 bg-white space-y-3">
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-wine flex items-center gap-2">
                    <HelpCircle className="w-5 h-5" />
                    {t.dashboards.help}
                  </h2>
                  <p className="text-sm text-stone-600">Need help with measurements or an order in Guntur?</p>
                  <Link href="/contact">
                    <Button variant="outline">Open Support Desk</Button>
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
