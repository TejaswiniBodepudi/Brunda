'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Image as ImageIcon,
  IndianRupee,
  Plus,
  Scissors,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  createTailorService,
  deleteTailorService,
  fetchOrders,
  fetchTailorEarnings,
  fetchTailorOverview,
  fetchTailorSelfProfile,
  fetchTailorServices,
  OrderRecord,
  sendTailorQuotation,
  transitionOrderStatus,
  updateTailorSelfProfile,
  uploadImageFile,
} from '@/lib/api/dashboards';
import { fetchCategories, ServiceCategory, TailorServiceItem } from '@/lib/api/catalog';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { DashboardNavItem, DashboardShell } from '@/components/dashboard/DashboardShell';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivateMediaImage } from '@/components/ui/PrivateMediaImage';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function TailorDashboardInner() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState('new_orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof fetchTailorOverview>> | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [services, setServices] = useState<Array<TailorServiceItem & { is_active: boolean }>>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [earnings, setEarnings] = useState<Awaited<ReturnType<typeof fetchTailorEarnings>> | null>(null);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof fetchTailorSelfProfile>> | null>(null);

  // Quotation form state keyed by order id
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});
  const [quoteDates, setQuoteDates] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});

  // Service form
  const [svcCat, setSvcCat] = useState('');
  const [svcTitle, setSvcTitle] = useState('');
  const [svcTitleTe, setSvcTitleTe] = useState('');
  const [svcPrice, setSvcPrice] = useState('500');
  const [svcDays, setSvcDays] = useState('4');

  // Portfolio upload
  const [portCategory, setPortCategory] = useState('Saree Blouse');
  const [portDesc, setPortDesc] = useState('');
  const [uploadingPort, setUploadingPort] = useState(false);

  // Profile form
  const [profName, setProfName] = useState('');
  const [profArea, setProfArea] = useState('');
  const [profHours, setProfHours] = useState('');
  const [profMaxOrders, setProfMaxOrders] = useState('8');
  const [profAvail, setProfAvail] = useState<'available' | 'busy' | 'offline'>('available');

  const [confirmRejectOrder, setConfirmRejectOrder] = useState<OrderRecord | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, ords, svcs, cats, earn, prof] = await Promise.all([
        fetchTailorOverview(),
        fetchOrders(),
        fetchTailorServices(),
        fetchCategories(),
        fetchTailorEarnings(),
        fetchTailorSelfProfile(),
      ]);
      setOverview(ov);
      setOrders(ords);
      setServices(svcs);
      setCategories(cats);
      if (cats[0]) setSvcCat((prev) => prev || cats[0].id);
      setEarnings(earn);
      setProfile(prof);
      setProfName(prof.display_name);
      setProfArea(prof.service_area);
      setProfHours(prof.working_hours);
      setProfMaxOrders(String(prof.max_active_orders));
      setProfAvail(prof.availability);
    } catch {
      setError('Could not load Tailor Studio data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((c) => (c === msg ? null : c)), 3500);
  };

  const newRequests = orders.filter((o) =>
    ['requested', 'placed', 'quotation_sent', 'customer_approved', 'tailor_assigned'].includes(o.status)
  );
  const activeWork = orders.filter((o) =>
    [
      'accepted',
      'tailor_accepted',
      'material_pending',
      'measurement_confirmed',
      'stitching_in_progress',
      'stitching_started',
      'stitching_completed',
      'quality_check',
      'quality_inspection',
      'ready_for_pickup',
    ].includes(o.status)
  );

  const handleSendQuote = async (ord: OrderRecord) => {
    const amount = quoteAmounts[ord.id] || ord.subtotal_inr;
    if (!amount || Number(amount) <= 0) {
      showNotice('Enter a valid quotation price in ₹.');
      return;
    }
    await sendTailorQuotation(ord.id, {
      quoted_amount_inr: amount,
      estimated_due_date: quoteDates[ord.id] || undefined,
      quotation_notes: quoteNotes[ord.id] || '',
    });
    showNotice(`Quotation ₹${amount} sent to customer!`);
    await loadAll();
  };

  const handleTransition = async (orderId: string, toStatus: string) => {
    await transitionOrderStatus(orderId, toStatus);
    showNotice(`Order moved to ${toStatus.replace(/_/g, ' ')}`);
    await loadAll();
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcCat || !svcTitle.trim()) return;
    await createTailorService({
      category: svcCat,
      title: svcTitle,
      title_te: svcTitleTe,
      price_inr: svcPrice,
      estimated_days: Number(svcDays) || 4,
      is_active: true,
    });
    setSvcTitle('');
    setSvcTitleTe('');
    showNotice('Service added to your tailoring menu.');
    await loadAll();
  };

  const handleUploadPortfolio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploadingPort(true);
    try {
      const url = await uploadImageFile(file);
      const nextItems = [
        ...(profile.portfolio_items || []),
        {
          id: `${Date.now()}`,
          url,
          category: portCategory,
          description: portDesc || portCategory,
          is_cover: (profile.portfolio_items || []).length === 0,
        },
      ];
      const nextImages = [url, ...(profile.portfolio_images || [])];
      await updateTailorSelfProfile({ portfolio_items: nextItems, portfolio_images: nextImages });
      setPortDesc('');
      showNotice('Portfolio photo uploaded!');
      await loadAll();
    } catch {
      showNotice('Upload failed. Use JPEG, PNG, or WEBP under 5 MB.');
    } finally {
      setUploadingPort(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTailorSelfProfile({
      display_name: profName,
      service_area: profArea,
      working_hours: profHours,
      max_active_orders: Number(profMaxOrders) || 8,
      availability: profAvail,
    });
    showNotice('Profile & availability updated.');
    await loadAll();
  };

  const navItems: DashboardNavItem[] = [
    { key: 'new_orders', label: locale === 'te' ? 'కొత్త ఆర్డర్లు' : 'New Orders', subLabel: locale === 'te' ? 'New Orders' : 'కొత్త ఆర్డర్లు', icon: ClipboardList, badgeCount: newRequests.length },
    { key: 'my_work', label: locale === 'te' ? 'నా పని' : 'My Work', subLabel: locale === 'te' ? 'My Work' : 'నా పని', icon: Scissors, badgeCount: activeWork.length },
    { key: 'earnings', label: locale === 'te' ? 'నా ఆదాయం' : 'My Earnings', subLabel: locale === 'te' ? 'Earnings' : 'నా ఆదాయం', icon: IndianRupee },
    { key: 'services', label: t.dashboards.servicesAndPricing, subLabel: locale === 'te' ? 'Services' : 'సేవలు', icon: Plus },
    { key: 'portfolio', label: t.dashboards.portfolio, subLabel: locale === 'te' ? 'Portfolio' : 'ఫోటోలు', icon: ImageIcon },
    { key: 'profile', label: locale === 'te' ? 'నా ప్రొఫైల్' : 'My Profile', subLabel: locale === 'te' ? 'Profile' : 'నా ప్రొఫైల్', icon: UserCheck },
    { key: 'notifications', label: t.dashboards.notifications, icon: Bell },
    { key: 'help', label: locale === 'te' ? 'సహాయం' : 'Need Help?', subLabel: locale === 'te' ? 'Help' : 'సహాయం', icon: HelpCircle },
  ];

  const getNextStitchingOptions = (status: string): Array<{ to: string; labelEn: string; labelTe: string }> => {
    if (status === 'accepted' || status === 'tailor_accepted') {
      return [
        { to: 'material_pending', labelEn: 'Waiting for Fabric', labelTe: 'క్లాత్ కోసం వేచి ఉంది' },
        { to: 'stitching_in_progress', labelEn: 'Start Stitching', labelTe: 'కుట్టు ప్రారంభించండి' },
      ];
    }
    if (status === 'material_pending' || status === 'measurement_confirmed') {
      return [{ to: 'stitching_in_progress', labelEn: 'Start Stitching', labelTe: 'కుట్టు ప్రారంభించండి' }];
    }
    if (status === 'stitching_in_progress' || status === 'stitching_started') {
      return [
        { to: 'quality_check', labelEn: 'Quality Check', labelTe: 'నాణ్యత తనిఖీ' },
        { to: 'ready_for_pickup', labelEn: 'Ready for Pickup', labelTe: 'పికప్‌కు సిద్ధం' },
      ];
    }
    if (status === 'quality_check' || status === 'quality_inspection' || status === 'stitching_completed') {
      return [{ to: 'ready_for_pickup', labelEn: 'Mark Ready for Pickup', labelTe: 'పికప్‌కు సిద్ధంగా ఉంది' }];
    }
    return [];
  };

  return (
    <DashboardShell
      title={t.tailorDashboard.title}
      subtitle={t.tailorDashboard.subtitle}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {feedback && (
        <div role="status" className="mb-5 rounded-xl bg-emerald-100 text-emerald-900 px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 5 BIG EASY BILINGUAL ACTION BUTTONS AT TOP */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[
          { key: 'new_orders', te: 'కొత్త ఆర్డర్లు', en: 'New Orders', icon: ClipboardList },
          { key: 'my_work', te: 'నా పని', en: 'My Work', icon: Scissors },
          { key: 'earnings', te: 'నా ఆదాయం', en: 'My Earnings', icon: IndianRupee },
          { key: 'profile', te: 'నా ప్రొఫైల్', en: 'My Profile', icon: UserCheck },
          { key: 'help', te: 'సహాయం', en: 'Help', icon: HelpCircle },
        ].map((tile) => {
          const Icon = tile.icon;
          const active = activeTab === tile.key;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => setActiveTab(tile.key)}
              className={`min-h-[76px] p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-colors ${
                active
                  ? 'bg-tejstitch-wine text-white border-tejstitch-wine shadow-fashion'
                  : 'bg-white text-tejstitch-charcoal border-tejstitch-beige hover:border-tejstitch-rose'
              }`}
            >
              <Icon className={`w-6 h-6 shrink-0 ${active ? 'text-tejstitch-rose' : 'text-tejstitch-wine'}`} />
              <span className="min-w-0">
                <span className="block font-bold text-sm truncate">{tile.te}</span>
                <span className={`block text-[11px] truncate ${active ? 'text-tejstitch-cream' : 'text-stone-500'}`}>
                  {tile.en}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard title="Tailor Studio Error" message={error} onRetry={loadAll} retryLabel={t.network.retry} />
      ) : (
        <>
          {/* SUMMARY METRICS STRIP */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500 block">{locale === 'te' ? 'కొత్త అభ్యర్థనలు' : 'New Requests'}</span>
              <span className="text-2xl font-bold text-tejstitch-wine">{overview?.new_requests_count ?? 0}</span>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500 block">{locale === 'te' ? 'పనిలో ఉన్నవి' : 'In Progress'}</span>
              <span className="text-2xl font-bold text-tejstitch-charcoal">{overview?.in_progress_count ?? 0}</span>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500 block">{locale === 'te' ? 'ఈ నెల ఆదాయం' : 'Monthly Net Earnings'}</span>
              <span className="text-2xl font-bold text-emerald-700">₹{overview?.monthly_earnings_inr ?? '0.00'}</span>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500 block">{locale === 'te' ? 'ధృవీకరణ & రేటింగ్' : 'Verification & Rating'}</span>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={overview?.verification_status === 'verified' ? 'success' : 'neutral'}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {overview?.verification_status || 'pending'}
                </Badge>
                <span className="text-sm font-bold inline-flex items-center gap-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {overview?.rating_avg ?? '0.0'}
                </span>
              </div>
            </Card>
          </div>

          {/* NEW ORDERS & QUOTATIONS */}
          {activeTab === 'new_orders' && (
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                కొత్త ఆర్డర్లు / New Orders & Quotations
              </h2>
              {newRequests.length === 0 ? (
                <EmptyStateCard
                  title={locale === 'te' ? 'ప్రస్తుతం కొత్త ఆర్డర్లు లేవు' : 'No pending new requests'}
                  body={locale === 'te' ? 'కస్టమర్లు ఆర్డర్ పంపినప్పుడు ఇక్కడ కనిపిస్తాయి.' : 'New stitching requests from customers will appear here.'}
                />
              ) : (
                newRequests.map((ord) => (
                  <Card key={ord.id} className="p-6 bg-white space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-editorial text-xl font-bold text-tejstitch-wine">{ord.order_number}</span>
                          <Badge variant="wine">{ord.status.replace(/_/g, ' ')}</Badge>
                        </div>
                        <p className="text-sm font-semibold text-tejstitch-charcoal mt-1">
                          {ord.garment_type || ord.items[0]?.item_title} •{' '}
                          {locale === 'te' ? 'కస్టమర్' : 'Customer'}: {ord.customer_name}
                        </p>
                        {ord.customer_instructions && (
                          <p className="text-sm text-stone-600 mt-1">
                            {locale === 'te' ? 'సూచనలు' : 'Instructions'}: {ord.customer_instructions}
                          </p>
                        )}
                      </div>
                      <p className="text-xl font-bold text-tejstitch-charcoal">
                        ₹{ord.quoted_amount_inr || ord.total_inr}
                      </p>
                    </div>

                    {/* Authorized Customer Measurements */}
                    {ord.measurement_profile_summary && (
                      <div className="rounded-xl bg-tejstitch-cream p-3.5 space-y-2">
                        <p className="text-xs font-bold text-tejstitch-wine">
                          {locale === 'te' ? 'కస్టమర్ కొలతలు' : 'Customer Measurements'} (
                          {ord.measurement_profile_summary.profile_name} • {ord.measurement_profile_summary.unit})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {ord.measurement_profile_summary.values.map((v) => (
                            <span key={v.metric_key} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold border border-tejstitch-beige">
                              {locale === 'te' && v.label_te ? v.label_te : v.label_en}: {v.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reference photos */}
                    {ord.reference_image_urls && ord.reference_image_urls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ord.reference_image_urls.map((img, idx) => (
                          <PrivateMediaImage key={idx} src={img} alt="Design ref" className="h-20 w-20 rounded-xl object-cover border" />
                        ))}
                      </div>
                    )}

                    {/* Actions depending on status */}
                    {['requested', 'placed'].includes(ord.status) && (
                      <div className="rounded-xl border border-tejstitch-beige p-4 space-y-3 bg-tejstitch-cream/40">
                        <p className="text-xs font-bold text-tejstitch-wine">
                          {locale === 'te' ? 'ధర కోట్ పంపండి లేదా నేరుగా అంగీకరించండి' : 'Send Quotation OR Accept Directly'}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <Input
                            placeholder={locale === 'te' ? 'ధర ₹ (ఉదా: 650)' : 'Quote ₹ (e.g. 650)'}
                            type="number"
                            value={quoteAmounts[ord.id] || ''}
                            onChange={(e) => setQuoteAmounts((p) => ({ ...p, [ord.id]: e.target.value }))}
                          />
                          <Input
                            type="date"
                            aria-label={locale === 'te' ? 'డెలివరీ తేదీ' : 'Estimated due date'}
                            value={quoteDates[ord.id] || ''}
                            onChange={(e) => setQuoteDates((p) => ({ ...p, [ord.id]: e.target.value }))}
                          />
                          <Input
                            placeholder={locale === 'te' ? 'గమనిక (ఉదా: లైనింగ్ తో)' : 'Notes (e.g. includes lining)'}
                            value={quoteNotes[ord.id] || ''}
                            onChange={(e) => setQuoteNotes((p) => ({ ...p, [ord.id]: e.target.value }))}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          <Button size="sm" variant="primary" onClick={() => handleSendQuote(ord)}>
                            {t.dashboards.sendQuotation}
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => handleTransition(ord.id, 'accepted')}>
                            {locale === 'te' ? 'ఆర్డర్ అంగీకరించండి' : 'Accept Order'}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmRejectOrder(ord)}>
                            {t.dashboards.rejectOrder}
                          </Button>
                        </div>
                      </div>
                    )}

                    {ord.status === 'customer_approved' && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleTransition(ord.id, 'accepted')}>
                          {locale === 'te' ? 'ఆర్డర్‌ను అంగీకరించండి' : 'Confirm & Accept Approved Order'}
                        </Button>
                      </div>
                    )}
                  </Card>
                ))
              )}
            </div>
          )}

          {/* MY WORK */}
          {activeTab === 'my_work' && (
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">నా పని / Active Stitching Work</h2>
              {activeWork.length === 0 ? (
                <EmptyStateCard
                  title={locale === 'te' ? 'ప్రస్తుతం కుట్టు పనులు లేవు' : 'No active stitching work'}
                  body={locale === 'te' ? 'కొత్త ఆర్డర్లను అంగీకరించిన తర్వాత ఇక్కడ కనిపిస్తాయి.' : 'Accepted stitching orders will appear here.'}
                />
              ) : (
                activeWork.map((ord) => {
                  const nextOpts = getNextStitchingOptions(ord.status);
                  return (
                    <Card key={ord.id} className="p-6 bg-white space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-editorial text-xl font-bold text-tejstitch-wine">{ord.order_number}</span>
                            <Badge variant="wine">{ord.status.replace(/_/g, ' ')}</Badge>
                          </div>
                          <p className="text-sm text-stone-600 mt-1">
                            {ord.garment_type || ord.items[0]?.item_title} • Customer: {ord.customer_name}
                          </p>
                        </div>
                        <span className="text-lg font-bold text-tejstitch-charcoal">₹{ord.total_inr}</span>
                      </div>

                      {nextOpts.length > 0 && (
                        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-tejstitch-beige">
                          {nextOpts.map((opt) => (
                            <Button key={opt.to} size="sm" onClick={() => handleTransition(ord.id, opt.to)}>
                              {locale === 'te' ? opt.labelTe : opt.labelEn}
                            </Button>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {/* EARNINGS */}
          {activeTab === 'earnings' && (
            <div className="space-y-5">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">నా ఆదాయం / Earnings & Commissions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 bg-white">
                  <span className="text-xs text-stone-500">Completed Gross Value</span>
                  <p className="text-2xl font-bold text-tejstitch-charcoal mt-1">₹{earnings?.total_completed_gross_inr ?? '0.00'}</p>
                </Card>
                <Card className="p-5 bg-white">
                  <span className="text-xs text-stone-500">Platform Commission (10%)</span>
                  <p className="text-2xl font-bold text-stone-700 mt-1">₹{earnings?.total_commission_inr ?? '0.00'}</p>
                </Card>
                <Card className="p-5 bg-white border-2 border-emerald-200">
                  <span className="text-xs text-stone-500">Your Net Earnings</span>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">₹{earnings?.total_net_earnings_inr ?? '0.00'}</p>
                </Card>
                <Card className="p-5 bg-white">
                  <span className="text-xs text-stone-500">Pending Payout</span>
                  <p className="text-2xl font-bold text-tejstitch-wine mt-1">₹{earnings?.pending_payments_inr ?? '0.00'}</p>
                </Card>
              </div>

              <Card className="p-6 bg-white space-y-3">
                <h3 className="font-bold text-base text-tejstitch-charcoal">Completed Order Ledger (Server Calculated)</h3>
                {!earnings || earnings.transactions.length === 0 ? (
                  <p className="text-sm text-stone-500">Completed orders and commission breakdowns will appear here.</p>
                ) : (
                  <div className="space-y-2">
                    {earnings.transactions.map((tx) => (
                      <div key={tx.order_id} className="p-3 rounded-xl bg-tejstitch-cream flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-tejstitch-wine">{tx.order_number}</span>
                        <span>Gross: ₹{tx.gross_amount_inr}</span>
                        <span>Fee: ₹{tx.platform_fee_inr}</span>
                        <span className="font-bold text-emerald-700">Net: ₹{tx.partner_net_inr}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* SERVICES & PRICING */}
          {activeTab === 'services' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">Add Stitching Service</h2>
                <form onSubmit={handleAddService} className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold mb-1">Category</label>
                    <select
                      value={svcCat}
                      onChange={(e) => setSvcCat(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input label="Service Title (English)" value={svcTitle} onChange={(e) => setSvcTitle(e.target.value)} placeholder="Lining Blouse Stitching" />
                  <Input label="Service Title (Telugu)" value={svcTitleTe} onChange={(e) => setSvcTitleTe(e.target.value)} placeholder="లైనింగ్ బ్లౌజ్ కుట్టు" />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Starting Price (₹)" type="number" value={svcPrice} onChange={(e) => setSvcPrice(e.target.value)} />
                    <Input label="Est. Days" type="number" value={svcDays} onChange={(e) => setSvcDays(e.target.value)} />
                  </div>
                  <Button type="submit" className="w-full">
                    <Plus className="w-4 h-4" />
                    Add Service
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">Your Active Services</h2>
                {services.map((s) => (
                  <Card key={s.id} className="p-4 bg-white flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-tejstitch-burgundy">{s.category_name}</p>
                      <p className="font-bold text-base">{s.title}</p>
                      <p className="text-xs text-stone-500">₹{s.price_inr} • {s.estimated_days} days</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteTailorService(s.id);
                        showNotice('Service removed.');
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

          {/* PORTFOLIO */}
          {activeTab === 'portfolio' && (
            <div className="space-y-6">
              <Card className="p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">Upload Garment Work Photo</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input label="Category" value={portCategory} onChange={(e) => setPortCategory(e.target.value)} />
                  <Input label="Short Description" value={portDesc} onChange={(e) => setPortDesc(e.target.value)} placeholder="Bridal maggam work blouse" />
                </div>
                <label className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-tejstitch-wine text-white text-sm font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploadingPort ? 'Uploading...' : 'Select & Upload Photo'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUploadPortfolio} />
                </label>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(profile?.portfolio_items || []).map((item) => (
                  <Card key={item.id} className="overflow-hidden bg-white">
                    <img src={item.url} alt={item.description} className="h-48 w-full object-cover" />
                    <div className="p-3.5 flex items-center justify-between">
                      <div>
                        <Badge variant="beige">{item.category}</Badge>
                        <p className="text-xs text-stone-600 mt-1">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = (profile?.portfolio_items || []).filter((p) => p.id !== item.id);
                          await updateTailorSelfProfile({ portfolio_items: next });
                          await loadAll();
                        }}
                        className="p-1.5 text-stone-400 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* PROFILE & AVAILABILITY */}
          {activeTab === 'profile' && (
            <Card className="max-w-2xl p-6 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">నా ప్రొఫైల్ / Profile & Availability</h2>
                <Badge variant={profile?.verification_status === 'verified' ? 'success' : 'neutral'}>
                  {profile?.verification_status === 'verified' ? 'Verified' : 'Unverified (Pending Admin Review)'}
                </Badge>
              </div>
              {profile?.shg_name && <p className="text-sm font-semibold text-tejstitch-burgundy">SHG: {profile.shg_name}</p>}
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <Input label="Tailoring Name" value={profName} onChange={(e) => setProfName(e.target.value)} />
                <Input label="Service Area" value={profArea} onChange={(e) => setProfArea(e.target.value)} />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Working Hours" value={profHours} onChange={(e) => setProfHours(e.target.value)} />
                  <Input label="Max Active Orders" type="number" value={profMaxOrders} onChange={(e) => setProfMaxOrders(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Availability Status</label>
                  <select
                    value={profAvail}
                    onChange={(e) => setProfAvail(e.target.value as 'available' | 'busy' | 'offline')}
                    className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                  >
                    <option value="available">Available (Taking Orders)</option>
                    <option value="busy">Busy</option>
                    <option value="offline">Not Taking Orders</option>
                  </select>
                </div>
                <Button type="submit">Save Profile</Button>
              </form>
            </Card>
          )}

          {activeTab === 'notifications' && <NotificationsPanel />}

          {activeTab === 'help' && (
            <Card className="max-w-xl p-6 bg-white space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">సహాయం / Tailor Support (Guntur)</h2>
              <p className="text-sm text-stone-700">
                గుంటూరు టైలర్ సపోర్ట్ హెల్ప్‌లైన్: <strong>+91 863-000-0000</strong> (సోమ–శని, ఉదయం 9 నుండి రాత్రి 7 వరకు).
              </p>
              <Link href="/contact">
                <Button variant="outline">Open Support Desk</Button>
              </Link>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmRejectOrder)}
        title="Reject Stitching Request?"
        description={`Are you sure you want to reject order ${confirmRejectOrder?.order_number}?`}
        confirmLabel={t.dashboards.rejectOrder}
        onConfirm={async () => {
          if (confirmRejectOrder) {
            await handleTransition(confirmRejectOrder.id, 'rejected');
            setConfirmRejectOrder(null);
          }
        }}
        onCancel={() => setConfirmRejectOrder(null)}
      />
    </DashboardShell>
  );
}

export default function TailorDashboardPage() {
  return (
    <RoleGuard allowedRole="tailor">
      <TailorDashboardInner />
    </RoleGuard>
  );
}
