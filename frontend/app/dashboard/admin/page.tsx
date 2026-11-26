'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Home,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { translateOrderStatus, useI18n } from '@/lib/i18n';
import {
  assignOrderDelivery,
  createAdminCategory,
  fetchAdminCategories,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminVerifications,
  fetchNotificationDeliveryLogs,
  fetchOrders,
  fetchRefundList,
  fetchSystemIntegrationsHealth,
  NotificationDeliveryLogItem,
  OrderRecord,
  processAdminRefund,
  reviewAdminVerification,
  toggleAdminUserActive,
} from '@/lib/api/dashboards';
import { ServiceCategory } from '@/lib/api/catalog';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { DashboardNavItem, DashboardShell } from '@/components/dashboard/DashboardShell';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function AdminDashboardInner() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof fetchAdminOverview>> | null>(null);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof fetchAdminUsers>>>([]);
  const [verifications, setVerifications] = useState<Awaited<ReturnType<typeof fetchAdminVerifications>>['items']>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [refunds, setRefunds] = useState<Awaited<ReturnType<typeof fetchRefundList>>>([]);
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationDeliveryLogItem[]>([]);
  const [healthIntegrations, setHealthIntegrations] = useState<{
    database: { connected: boolean; engine: string };
    integrations: Record<string, boolean>;
  } | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [selectedAgentByOrder, setSelectedAgentByOrder] = useState<Record<string, string>>({});

  // Category creation
  const [catName, setCatName] = useState('');
  const [catNameTe, setCatNameTe] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catPrice, setCatPrice] = useState('350');

  const [confirmToggleUser, setConfirmToggleUser] = useState<{ id: string; full_name: string; is_active: boolean } | null>(
    null
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, usrs, vers, cats, ords, refs, dLogs, health] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminUsers({ role: userRoleFilter || undefined, search: userSearch || undefined }),
        fetchAdminVerifications(),
        fetchAdminCategories(),
        fetchOrders(),
        fetchRefundList(),
        fetchNotificationDeliveryLogs().catch(() => []),
        fetchSystemIntegrationsHealth().catch(() => null),
      ]);
      setOverview(ov);
      setUsers(usrs);
      setVerifications(vers.items);
      setCategories(cats);
      setOrders(ords);
      setRefunds(refs);
      setDeliveryLogs(dLogs);
      if (health) setHealthIntegrations(health);
    } catch {
      setError(locale === 'te' ? 'అడ్మిన్ డ్యాష్‌బోర్డ్ వివరాలు లోడ్ కాలేదు.' : 'Could not load Admin HQ data.');
    } finally {
      setLoading(false);
    }
  }, [userRoleFilter, userSearch, locale]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((c) => (c === msg ? null : c)), 3500);
  };

  const deliveryAgents = verifications.filter((v) => v.entity_type === 'delivery_agent');
  const filteredOrders = orders.filter((o) => (!orderStatusFilter ? true : o.status === orderStatusFilter));

  const handleReviewVerification = async (
    entity_type: string,
    entity_id: string,
    decision: 'verified' | 'rejected' | 'suspended'
  ) => {
    await reviewAdminVerification({ entity_type, entity_id, decision });
    const decLabel = translateOrderStatus(decision, locale);
    showNotice(locale === 'te' ? `భాగస్వామి స్థితి "${decLabel}" కు మార్చబడింది.` : `Partner status set to ${decLabel}.`);
    await loadAll();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !catSlug.trim()) return;
    await createAdminCategory({
      name: catName,
      name_te: catNameTe,
      slug: catSlug,
      base_starting_price_inr: catPrice,
    });
    setCatName('');
    setCatNameTe('');
    setCatSlug('');
    showNotice(locale === 'te' ? 'సేవా వర్గం జోడించబడింది.' : 'Service category added.');
    await loadAll();
  };

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: t.dashboards.overview, icon: Home },
    { key: 'users', label: t.dashboards.users, icon: Users, badgeCount: overview?.pending_verifications },
    { key: 'orders', label: t.dashboards.myOrders, icon: ClipboardList, badgeCount: overview?.active_orders },
    { key: 'categories', label: t.dashboards.categories, icon: FolderKanban },
    { key: 'analytics', label: t.dashboards.analytics, icon: BarChart3 },
    { key: 'notifications', label: t.dashboards.notifications, icon: Bell },
  ];

  const maxOrderDayCount = Math.max(
    1,
    ...(overview?.analytics.orders_by_day.map((d) => d.count) || [1])
  );

  return (
    <DashboardShell
      title={locale === 'te' ? 'అడ్మిన్ కంట్రోల్ సెంటర్' : 'TEJSTITCH Admin HQ'}
      subtitle={locale === 'te' ? 'కార్యకలాపాలు, ధృవీకరణలు & విశ్లేషణ' : 'Platform Operations, Verifications & Analytics'}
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

      {loading ? (
        <LoadingSkeletonGrid count={4} />
      ) : error ? (
        <ErrorStateCard title={t.common.errorTitle} message={error} onRetry={loadAll} retryLabel={t.network.retry} />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'కస్టమర్లు' : 'Customers'}</span>
                  <p className="text-2xl font-bold text-tejstitch-wine">{overview?.total_customers ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'టైలర్లు / బొటిక్‌లు' : 'Tailors / Boutiques'}</span>
                  <p className="text-2xl font-bold text-tejstitch-charcoal">
                    {overview?.total_tailors ?? 0} / {overview?.total_boutiques ?? 0}
                  </p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'డెలివరీ భాగస్వాములు' : 'Delivery Agents'}</span>
                  <p className="text-2xl font-bold text-tejstitch-charcoal">{overview?.total_delivery_agents ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white border-2 border-amber-200">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'పెండింగ్ ధృవీకరణలు' : 'Pending Verifications'}</span>
                  <p className="text-2xl font-bold text-amber-700">{overview?.pending_verifications ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'సక్రియ / పూర్తయిన ఆర్డర్లు' : 'Active / Completed Orders'}</span>
                  <p className="text-2xl font-bold text-emerald-700">
                    {overview?.active_orders ?? 0} / {overview?.completed_orders ?? 0}
                  </p>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 bg-tejstitch-wine text-white border-none">
                  <span className="text-xs uppercase text-tejstitch-rose font-semibold">
                    {locale === 'te' ? 'పూర్తయిన ఆర్డర్ల మొత్తం విలువ (GMV)' : 'Completed Sales Volume (GMV)'}
                  </span>
                  <p className="font-editorial text-3xl font-bold mt-1">₹{overview?.platform_gmv_inr ?? '0.00'}</p>
                  <p className="text-sm text-tejstitch-cream/90 mt-2">
                    {locale === 'te' ? 'ప్లాట్‌ఫారమ్ కమిషన్ ఆదాయం' : 'Platform Commission Earned'}:{' '}
                    <strong>₹{overview?.platform_commission_inr ?? '0.00'}</strong>
                  </p>
                </Card>

                <Card className="p-6 bg-white space-y-3">
                  <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                    {locale === 'te' ? 'ఇటీవలి ఆడిట్ వివరాలు' : 'Recent Audit Events'}
                  </h3>
                  {(overview?.recent_audits || []).length === 0 ? (
                    <p className="text-sm text-stone-500">
                      {locale === 'te' ? 'ఇంకా భద్రతా లేదా ధృవీకరణ ఆడిట్ సంఘటనలు నమోదు కాలేదు.' : 'No security or verification audit events recorded yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
                      {(overview?.recent_audits || []).map((a) => (
                        <div key={a.id} className="flex items-center justify-between border-b border-tejstitch-beige/60 pb-1.5">
                          <span>
                            <strong>{a.action}</strong> ({a.resource_type})
                          </span>
                          <span className="text-stone-500">{a.actor__full_name || (locale === 'te' ? 'సిస్టమ్' : 'System')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {healthIntegrations && (
                <Card className="p-6 bg-white space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                      {locale === 'te' ? 'బాహ్య సేవలు & సిస్టమ్ సిద్ధత' : 'External Services & Readiness'}
                    </h3>
                    <Badge variant={healthIntegrations.database.connected ? 'success' : 'neutral'}>
                      {locale === 'te' ? 'డేటాబేస్' : 'Database'}:{' '}
                      {healthIntegrations.database.connected
                        ? locale === 'te' ? 'కనెక్ట్ అయింది' : 'Connected'
                        : locale === 'te' ? 'ఆఫ్‌లైన్' : 'Offline'}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    {Object.entries(healthIntegrations.integrations).map(([key, configured]) => (
                      <div
                        key={key}
                        className="rounded-xl border border-tejstitch-beige bg-tejstitch-cream/50 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-tejstitch-charcoal capitalize">
                          {key.replace(/_configured$/, '').replace(/_/g, ' ')}
                        </span>
                        <Badge variant={configured ? 'success' : 'neutral'}>
                          {configured ? (locale === 'te' ? 'సిద్ధం' : 'Configured') : (locale === 'te' ? 'అమర్చలేదు' : 'Unconfigured')}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  {deliveryLogs.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <h4 className="text-xs font-bold uppercase text-stone-500">
                        {locale === 'te' ? 'ఇటీవలి నోటిఫికేషన్ లాగ్‌లు' : 'Recent Notification Logs'} ({deliveryLogs.length})
                      </h4>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                        {deliveryLogs.slice(0, 8).map((dl) => (
                          <div
                            key={dl.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-tejstitch-beige/60 pb-1.5"
                          >
                            <span>
                              <strong>{dl.channel}</strong> • {dl.event_type} → {dl.recipient_masked || (locale === 'te' ? 'వినియోగదారు' : 'user')}
                            </span>
                            <Badge variant={dl.status === 'delivered' || dl.status === 'sent' ? 'success' : 'neutral'}>
                              {translateOrderStatus(dl.status, locale)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-8">
              {/* Verification Queue */}
              <div className="space-y-3">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6" />
                  {locale === 'te' ? 'భాగస్వామి & స్వయం సహాయక సంఘ ధృవీకరణలు' : 'Partner & SHG Verifications'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {verifications.map((item) => (
                    <Card key={`${item.entity_type}_${item.id}`} className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="beige">{translateOrderStatus(item.entity_type, locale)}</Badge>
                          <Badge variant={item.verification_status === 'verified' ? 'success' : 'neutral'}>
                            {translateOrderStatus(item.verification_status, locale)}
                          </Badge>
                        </div>
                        <p className="font-bold text-sm mt-1">{item.name}</p>
                        <p className="text-xs text-stone-500">
                          {item.city} • {item.phone}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {item.verification_status !== 'verified' && (
                          <Button size="sm" onClick={() => handleReviewVerification(item.entity_type, item.id, 'verified')}>
                            {locale === 'te' ? 'ఆమోదించండి' : 'Approve'}
                          </Button>
                        )}
                        {item.verification_status !== 'rejected' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReviewVerification(item.entity_type, item.id, 'rejected')}
                          >
                            {locale === 'te' ? 'తిరస్కరించండి' : 'Reject'}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Users Directory */}
              <div className="space-y-4">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'వినియోగదారులందరూ' : 'All Users'}
                </h2>
                <div className="flex flex-wrap gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder={locale === 'te' ? 'పేరు, ఫోన్, నగరం వెతకండి...' : 'Search name, phone, city...'}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-tejstitch-beige bg-white text-sm"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-tejstitch-beige bg-white text-sm"
                  >
                    <option value="">{locale === 'te' ? 'అన్ని పాత్రలు' : 'All Roles'}</option>
                    <option value="customer">{locale === 'te' ? 'కస్టమర్' : 'Customer'}</option>
                    <option value="tailor">{locale === 'te' ? 'టైలర్' : 'Tailor'}</option>
                    <option value="boutique">{locale === 'te' ? 'బొటిక్' : 'Boutique'}</option>
                    <option value="delivery_agent">{locale === 'te' ? 'డెలివరీ' : 'Delivery'}</option>
                    <option value="admin">{locale === 'te' ? 'అడ్మిన్' : 'Admin'}</option>
                  </select>
                </div>

                <div className="space-y-2.5">
                  {users.map((u) => (
                    <Card key={u.id} className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm">
                          {u.full_name} <span className="text-xs font-normal text-stone-500">({translateOrderStatus(u.role, locale)})</span>
                        </p>
                        <p className="text-xs text-stone-500">
                          {u.phone} • {u.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={u.is_active ? 'success' : 'neutral'}>
                          {u.is_active ? (locale === 'te' ? 'సక్రియం' : 'Active') : (locale === 'te' ? 'సస్పెండ్ చేయబడింది' : 'Suspended')}
                        </Badge>
                        {u.role !== 'admin' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmToggleUser(u)}
                          >
                            {u.is_active
                              ? locale === 'te' ? 'సస్పెండ్ చేయండి' : 'Suspend'
                              : locale === 'te' ? 'పునరుద్ధరించండి' : 'Reactivate'}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'ప్లాట్‌ఫారమ్ ఆర్డర్ల పర్యవేక్షణ' : 'Platform Order Monitor'}
                </h2>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="min-h-[42px] px-3 rounded-xl border border-tejstitch-beige bg-white text-sm"
                >
                  <option value="">{locale === 'te' ? 'అన్ని స్థితులు' : 'All Statuses'}</option>
                  <option value="requested">{translateOrderStatus('requested', locale)}</option>
                  <option value="quotation_sent">{translateOrderStatus('quotation_sent', locale)}</option>
                  <option value="stitching_in_progress">{translateOrderStatus('stitching_in_progress', locale)}</option>
                  <option value="ready_for_pickup">{translateOrderStatus('ready_for_pickup', locale)}</option>
                  <option value="delivered">{translateOrderStatus('delivered', locale)}</option>
                </select>
              </div>

              {filteredOrders.map((ord) => (
                <Card key={ord.id} className="p-5 bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-tejstitch-wine">{ord.order_number}</span>{' '}
                      <Badge variant="wine">{translateOrderStatus(ord.status, locale)}</Badge>
                      <p className="text-xs text-stone-600 mt-1">
                        {locale === 'te' ? 'కస్టమర్' : 'Customer'}: {ord.customer_name} • {locale === 'te' ? 'టైలర్ / బొటిక్' : 'Tailor/Boutique'}:{' '}
                        {ord.tailor_name || ord.boutique_name || '—'}
                      </p>
                    </div>
                    <span className="font-bold text-tejstitch-charcoal">₹{ord.total_inr}</span>
                  </div>

                  {deliveryAgents.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-tejstitch-beige">
                      <select
                        value={selectedAgentByOrder[ord.id] || ''}
                        onChange={(e) => setSelectedAgentByOrder((p) => ({ ...p, [ord.id]: e.target.value }))}
                        className="min-h-[40px] px-3 rounded-xl border border-tejstitch-beige text-xs"
                      >
                        <option value="">{locale === 'te' ? 'డెలివరీ భాగస్వామిని కేటాయించండి...' : 'Assign Delivery Agent...'}</option>
                        {deliveryAgents.map((ag) => (
                          <option key={ag.id} value={ag.id}>
                            {ag.name} ({ag.city})
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!selectedAgentByOrder[ord.id]}
                        onClick={async () => {
                          await assignOrderDelivery(ord.id, selectedAgentByOrder[ord.id]);
                          showNotice(
                            locale === 'te'
                              ? `${ord.order_number} ఆర్డర్‌కు డెలివరీ కేటాయించబడింది.`
                              : `Delivery assigned for ${ord.order_number}`
                          );
                          await loadAll();
                        }}
                      >
                        {locale === 'te' ? 'డెలివరీ కేటాయించండి' : 'Assign Delivery'}
                      </Button>
                    </div>
                  )}
                </Card>
              ))}

              <div className="pt-6 space-y-3">
                <h3 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'రీఫండ్ అభ్యర్థనలు' : 'Refund Requests'} ({refunds.length})
                </h3>
                {refunds.length === 0 ? (
                  <Card className="p-4 bg-white text-sm text-stone-500">
                    {locale === 'te' ? 'ఇంకా రీఫండ్ అభ్యర్థనలు లేవు.' : 'No refund requests recorded.'}
                  </Card>
                ) : (
                  refunds.map((rf) => (
                    <Card key={rf.id} className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm text-tejstitch-wine">
                          {rf.order_number} • ₹{rf.amount_inr}
                        </p>
                        <p className="text-xs text-stone-600">
                          {locale === 'te' ? 'కారణం' : 'Reason'}: {rf.reason} • {locale === 'te' ? 'స్థితి' : 'Status'}:{' '}
                          <strong>{translateOrderStatus(rf.status, locale)}</strong>
                        </p>
                      </div>
                      {rf.status === 'requested' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={async () => {
                              await processAdminRefund(rf.id, 'approve');
                              showNotice(
                                locale === 'te'
                                  ? `${rf.order_number} రీఫండ్ ప్రాసెస్ చేయబడింది.`
                                  : `Refund processed for ${rf.order_number}`
                              );
                              await loadAll();
                            }}
                          >
                            {locale === 'te' ? 'ఆమోదించి ప్రాసెస్ చేయండి' : 'Approve & Process'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await processAdminRefund(rf.id, 'reject');
                              showNotice(
                                locale === 'te'
                                  ? `${rf.order_number} రీఫండ్ తిరస్కరించబడింది.`
                                  : `Refund declined for ${rf.order_number}`
                              );
                              await loadAll();
                            }}
                          >
                            {locale === 'te' ? 'తిరస్కరించండి' : 'Reject'}
                          </Button>
                        </div>
                      )}
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'సేవా వర్గాన్ని జోడించండి' : 'Add Service Category'}
                </h2>
                <form onSubmit={handleCreateCategory} className="space-y-3">
                  <Input label={locale === 'te' ? 'పేరు (ఇంగ్లీష్)' : 'Name (English)'} value={catName} onChange={(e) => setCatName(e.target.value)} />
                  <Input label={locale === 'te' ? 'పేరు (తెలుగు)' : 'Name (Telugu)'} value={catNameTe} onChange={(e) => setCatNameTe(e.target.value)} />
                  <Input label={locale === 'te' ? 'స్లగ్ (URL పేరు)' : 'Slug'} value={catSlug} onChange={(e) => setCatSlug(e.target.value)} placeholder="pattu-blouse" />
                  <Input label={locale === 'te' ? 'ప్రారంభ ధర (₹)' : 'Base Starting Price (₹)'} type="number" value={catPrice} onChange={(e) => setCatPrice(e.target.value)} />
                  <Button type="submit" className="w-full">{locale === 'te' ? 'వర్గాన్ని జోడించండి' : 'Add Category'}</Button>
                </form>
              </Card>
              <div className="lg:col-span-7 space-y-3">
                {categories.map((c) => (
                  <Card key={c.id} className="p-4 bg-white flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">{locale === 'te' && c.name_te ? c.name_te : c.name}</p>
                      <p className="text-xs text-stone-500">{locale === 'te' ? c.name : c.name_te} • {c.slug}</p>
                    </div>
                    <Badge variant="beige">₹{c.base_starting_price_inr}+</Badge>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'ప్లాట్‌ఫారమ్ విశ్లేషణలు' : 'Platform Analytics'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 bg-white space-y-4">
                  <h3 className="font-bold text-base text-tejstitch-charcoal">
                    {locale === 'te' ? 'తేదీల వారీగా ఆర్డర్లు' : 'Orders by Date'}
                  </h3>
                  {(overview?.analytics.orders_by_day || []).length === 0 ? (
                    <p className="text-sm text-stone-500">
                      {locale === 'te' ? 'ఇంకా ఆర్డర్ల చరిత్ర లేదు.' : 'No order history recorded yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {overview?.analytics.orders_by_day.map((row) => (
                        <div key={row.day} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span>{row.day}</span>
                            <span className="font-bold">
                              {row.count} {locale === 'te' ? 'ఆర్డర్లు' : 'orders'} (₹{row.revenue_inr})
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-tejstitch-beige overflow-hidden">
                            <div
                              className="h-full bg-tejstitch-wine rounded-full"
                              style={{ width: `${Math.round((row.count / maxOrderDayCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-6 bg-white space-y-4">
                  <h3 className="font-bold text-base text-tejstitch-charcoal">
                    {locale === 'te' ? 'స్థితి వారీగా ఆర్డర్లు' : 'Orders by Status'}
                  </h3>
                  {(overview?.analytics.orders_by_status || []).length === 0 ? (
                    <p className="text-sm text-stone-500">
                      {locale === 'te' ? 'ఇంకా ఆర్డర్లు లేవు.' : 'No orders placed yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {overview?.analytics.orders_by_status.map((s) => (
                        <div key={s.status} className="flex items-center justify-between text-sm p-2 rounded-lg bg-tejstitch-cream">
                          <span className="font-medium">{translateOrderStatus(s.status, locale)}</span>
                          <Badge variant="wine">{s.count}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && <NotificationsPanel />}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmToggleUser)}
        title={
          confirmToggleUser?.is_active
            ? locale === 'te' ? 'వినియోగదారు ఖాతాను సస్పెండ్ చేయాలా?' : 'Suspend User Account?'
            : locale === 'te' ? 'వినియోగదారు ఖాతాను పునరుద్ధరించాలా?' : 'Reactivate User Account?'
        }
        description={
          locale === 'te'
            ? `${confirmToggleUser?.full_name ?? ''} ఖాతా స్థితి మార్పును నిర్ధారించండి.`
            : `Confirm account status change for ${confirmToggleUser?.full_name ?? ''}.`
        }
        onConfirm={async () => {
          if (confirmToggleUser) {
            await toggleAdminUserActive(confirmToggleUser.id);
            setConfirmToggleUser(null);
            showNotice(locale === 'te' ? 'వినియోగదారు ఖాతా స్థితి నవీకరించబడింది.' : 'User account status updated.');
            await loadAll();
          }
        }}
        onCancel={() => setConfirmToggleUser(null)}
      />
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <RoleGuard allowedRole="admin">
      <AdminDashboardInner />
    </RoleGuard>
  );
}
