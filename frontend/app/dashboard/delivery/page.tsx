'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Home,
  IndianRupee,
  MapPin,
  Phone,
  Truck,
  Upload,
  User,
} from 'lucide-react';
import { translateOrderStatus, useI18n } from '@/lib/i18n';
import {
  DeliveryAssignmentItem,
  estimateOrderRouteDistance,
  fetchDeliveryAssignments,
  fetchDeliveryOverview,
  fetchDeliverySelfProfile,
  MapsDistanceResult,
  transitionDeliveryStatus,
  updateDeliverySelfProfile,
  uploadImageFile,
} from '@/lib/api/dashboards';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { DashboardNavItem, DashboardShell } from '@/components/dashboard/DashboardShell';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function DeliveryDashboardInner() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState('assignments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof fetchDeliveryOverview>> | null>(null);
  const [assignments, setAssignments] = useState<DeliveryAssignmentItem[]>([]);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof fetchDeliverySelfProfile>> | null>(null);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [routeEstimates, setRouteEstimates] = useState<Record<string, MapsDistanceResult>>({});

  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [dutyStatus, setDutyStatus] = useState<'available' | 'on_delivery' | 'offline'>('available');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, list, prof] = await Promise.all([
        fetchDeliveryOverview(),
        fetchDeliveryAssignments(),
        fetchDeliverySelfProfile(),
      ]);
      setOverview(ov);
      setAssignments(list);
      setProfile(prof);
      setVehicleType(prof.vehicle_type);
      setVehicleNumber(prof.vehicle_number);
      setDutyStatus(prof.duty_status);
    } catch {
      setError(locale === 'te' ? 'డెలివరీ పనులు లోడ్ కాలేదు.' : 'Could not load delivery assignments.');
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((c) => (c === msg ? null : c)), 3500);
  };

  const handleUploadProof = async (deliveryId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file, { visibility: 'private', category: 'delivery_proof' });
      setProofUrls((p) => ({ ...p, [deliveryId]: url }));
      showNotice(
        locale === 'te'
          ? 'రుజువు ఫోటో సురక్షితంగా అప్‌లోడ్ అయింది. జత చేయడానికి డెలివరీ నిర్ధారించండి నొక్కండి.'
          : 'Proof photo uploaded securely. Click Confirm Delivery to attach.'
      );
    } catch {
      showNotice(t.common.uploadFailed);
    }
  };

  const handleStep = async (deliveryId: string, toStatus: string) => {
    await transitionDeliveryStatus(deliveryId, {
      to_status: toStatus,
      proof_image_url: proofUrls[deliveryId] || undefined,
    });
    const label = translateOrderStatus(toStatus, locale);
    showNotice(locale === 'te' ? `డెలివరీ స్థితి "${label}" కు మార్చబడింది.` : `Delivery updated to ${label}.`);
    await loadAll();
  };

  const handleEstimateRoute = async (deliveryId: string, orderId: string) => {
    try {
      const est = await estimateOrderRouteDistance(orderId);
      setRouteEstimates((prev) => ({ ...prev, [deliveryId]: est }));
    } catch {
      showNotice(
        locale === 'te'
          ? 'ఈ ఆర్డర్ కోసం దారి వివరాలు అందుబాటులో లేవు.'
          : 'Route directions could not be computed for this order.'
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDeliverySelfProfile({
      vehicle_type: vehicleType,
      vehicle_number: vehicleNumber,
      duty_status: dutyStatus,
    });
    showNotice(locale === 'te' ? 'డెలివరీ ప్రొఫైల్ & డ్యూటీ స్థితి నవీకరించబడ్డాయి.' : 'Delivery profile & duty status updated.');
    await loadAll();
  };

  const getNextDeliveryAction = (status: string): Array<{ to: string; label: string }> => {
    switch (status) {
      case 'assigned':
      case 'pickup_scheduled':
        return [
          { to: 'arrived_pickup', label: locale === 'te' ? 'పికప్ వద్దకు చేరాము' : 'Arrived at Pickup' },
          { to: 'picked_up', label: locale === 'te' ? 'పికప్ నిర్ధారించండి' : 'Confirm Pickup' },
        ];
      case 'arrived_pickup':
        return [{ to: 'picked_up', label: locale === 'te' ? 'పికప్ నిర్ధారించండి' : 'Confirm Pickup' }];
      case 'picked_up':
        return [{ to: 'out_for_delivery', label: locale === 'te' ? 'డెలివరీకి బయలుదేరాము' : 'Out for Delivery' }];
      case 'out_for_delivery':
        return [
          { to: 'arrived_destination', label: locale === 'te' ? 'చిరునామా వద్దకు చేరాము' : 'Arrived at Destination' },
          { to: 'delivered', label: locale === 'te' ? 'డెలివరీ నిర్ధారించండి' : 'Confirm Delivery' },
        ];
      case 'arrived_destination':
        return [{ to: 'delivered', label: locale === 'te' ? 'డెలివరీ నిర్ధారించండి' : 'Confirm Delivery' }];
      default:
        return [];
    }
  };

  const navItems: DashboardNavItem[] = [
    { key: 'assignments', label: t.dashboards.deliveries, icon: Truck, badgeCount: assignments.filter((a) => a.status !== 'delivered').length },
    { key: 'overview', label: t.dashboards.overview, icon: Home },
    { key: 'profile', label: t.dashboards.profile, icon: User },
    { key: 'notifications', label: t.dashboards.notifications, icon: Bell },
  ];

  return (
    <DashboardShell
      title={locale === 'te' ? 'డెలివరీ పార్టనర్ యాప్' : 'Delivery Partner Dashboard'}
      subtitle={profile?.city || 'Guntur'}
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
        <LoadingSkeletonGrid count={2} />
      ) : error ? (
        <ErrorStateCard title={t.common.errorTitle} message={error} onRetry={loadAll} retryLabel={t.network.retry} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500">{locale === 'te' ? 'ఈరోజు పనులు' : "Today's Tasks"}</span>
              <p className="text-2xl font-bold text-tejstitch-wine">{overview?.today_assignments_count ?? 0}</p>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500">{locale === 'te' ? 'పికప్ పెండింగ్' : 'Pending Pickups'}</span>
              <p className="text-2xl font-bold text-amber-700">{overview?.pending_pickups_count ?? 0}</p>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500">{locale === 'te' ? 'డెలివరీ చేయాల్సినవి' : 'To Deliver'}</span>
              <p className="text-2xl font-bold text-tejstitch-charcoal">{overview?.items_to_deliver_count ?? 0}</p>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500">{locale === 'te' ? 'పూర్తయినవి' : 'Completed'}</span>
              <p className="text-2xl font-bold text-emerald-700">{overview?.completed_deliveries_count ?? 0}</p>
            </Card>
            <Card className="p-4 bg-white">
              <span className="text-xs text-stone-500 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5" /> {locale === 'te' ? 'సంపాదన' : 'Earnings'}
              </span>
              <p className="text-2xl font-bold text-tejstitch-wine">₹{overview?.earnings_inr ?? '0.00'}</p>
            </Card>
          </div>

          {activeTab === 'assignments' && (
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'కేటాయించిన డెలివరీలు' : 'Assigned Deliveries'}
              </h2>
              {assignments.length === 0 ? (
                <EmptyStateCard
                  title={locale === 'te' ? 'ప్రస్తుతం డెలివరీలు లేవు' : 'No assigned deliveries right now'}
                  body={locale === 'te' ? 'TEJSTITCH మీకు కేటాయించిన డెలివరీలు మాత్రమే ఇక్కడ కనిపిస్తాయి.' : 'Only deliveries assigned to your account by TEJSTITCH appear here.'}
                />
              ) : (
                assignments.map((d) => {
                  const nextSteps = getNextDeliveryAction(d.status);
                  return (
                    <Card key={d.id} className="p-5 bg-white space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-editorial text-xl font-bold text-tejstitch-wine">{d.order_number}</span>
                          <Badge variant="wine">{translateOrderStatus(d.status, locale)}</Badge>
                          {d.customer_name && (
                            <span className="text-xs font-semibold text-stone-600">• {d.customer_name}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          {d.customer_contact_phone && (
                            <a
                              href={`tel:${d.customer_contact_phone}`}
                              className="inline-flex items-center gap-1 rounded-xl border border-tejstitch-beige bg-tejstitch-cream px-2.5 py-1 text-xs font-semibold text-tejstitch-wine hover:bg-tejstitch-beige/60"
                            >
                              <Phone className="w-3.5 h-3.5" /> {d.customer_contact_phone}
                            </a>
                          )}
                          <span className="font-bold text-emerald-700">
                            {locale === 'te' ? 'రుసుము' : 'Fee'}: ₹{d.delivery_fee_inr}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="rounded-xl bg-tejstitch-cream p-3.5 space-y-1.5">
                          <p className="text-xs font-bold text-tejstitch-burgundy uppercase">
                            {locale === 'te' ? 'పికప్ చిరునామా' : 'Pickup Address'}
                          </p>
                          <p className="text-tejstitch-charcoal">{d.pickup_address_snapshot || d.city}</p>
                          {d.pickup_map_url && (
                            <a
                              href={d.pickup_map_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-tejstitch-wine underline"
                            >
                              <MapPin className="w-3.5 h-3.5" />{' '}
                              {locale === 'te' ? 'మ్యాప్ లింక్ తెరవండి' : 'Open Map Fallback'}{' '}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="rounded-xl bg-tejstitch-cream p-3.5 space-y-1.5">
                          <p className="text-xs font-bold text-tejstitch-burgundy uppercase">
                            {locale === 'te' ? 'డెలివరీ చిరునామా' : 'Delivery Address'}
                          </p>
                          <p className="text-tejstitch-charcoal">{d.delivery_address_snapshot || d.city}</p>
                          {d.delivery_map_url && (
                            <a
                              href={d.delivery_map_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-tejstitch-wine underline"
                            >
                              <MapPin className="w-3.5 h-3.5" />{' '}
                              {locale === 'te' ? 'మ్యాప్ లింక్ తెరవండి' : 'Open Map Fallback'}{' '}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      {routeEstimates[d.id] && (
                        <div className="rounded-xl border border-tejstitch-beige bg-tejstitch-cream/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="space-y-0.5">
                            <span className="font-bold text-tejstitch-wine">
                              {routeEstimates[d.id].mode === 'google_maps'
                                ? locale === 'te' ? 'గూగుల్ మ్యాప్స్ దారి' : 'Google Maps Route'
                                : locale === 'te' ? 'మ్యాప్ దారి లింక్' : 'Map Directions'}
                            </span>
                            <p className="text-stone-600">
                              {routeEstimates[d.id].distance_km !== null
                                ? `${routeEstimates[d.id].distance_km} km • ~${routeEstimates[d.id].duration_minutes} ${locale === 'te' ? 'నిమిషాలు' : 'mins'}`
                                : locale === 'te'
                                  ? 'కింద ఉన్న మ్యాప్ దారి లింక్‌ను తెరవండి.'
                                  : 'Open full route directions below.'}
                            </p>
                          </div>
                          <a
                            href={routeEstimates[d.id].directions_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-tejstitch-wine underline"
                          >
                            {locale === 'te' ? 'దారి చూడండి' : 'Open Directions'} <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}

                      {d.status !== 'delivered' && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-tejstitch-beige">
                          {nextSteps.map((st) => (
                            <Button key={st.to} size="sm" onClick={() => handleStep(d.id, st.to)}>
                              {st.label}
                            </Button>
                          ))}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleEstimateRoute(d.id, d.order)}
                          >
                            {locale === 'te' ? 'దూరం & దారి' : 'Route Estimate'}
                          </Button>
                          <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-tejstitch-beige text-xs font-semibold cursor-pointer hover:bg-tejstitch-cream">
                            <Upload className="w-3.5 h-3.5 text-tejstitch-wine" />
                            <span>
                              {proofUrls[d.id]
                                ? locale === 'te' ? 'రుజువు సిద్ధం' : 'Proof Ready'
                                : locale === 'te' ? 'డెలివరీ ఫోటో అప్‌లోడ్' : 'Upload Proof'}
                            </span>
                            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleUploadProof(d.id, e)} />
                          </label>
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'overview' && (
            <Card className="p-6 bg-white space-y-2">
              <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'మ్యాప్స్ & భద్రతా సమాచారం' : 'Maps & Safety Notice'}
              </h2>
              <p className="text-sm text-stone-600">
                {locale === 'te'
                  ? 'మీకు కేటాయించిన పికప్ మరియు డెలివరీ చిరునామాలకు సురక్షిత Google Maps లింక్‌లు అందుబాటులో ఉంటాయి.'
                  : 'Address details and safe Google Maps direction links are provided for your assigned pickups and deliveries.'}
              </p>
            </Card>
          )}

          {activeTab === 'profile' && (
            <Card className="max-w-xl p-6 bg-white space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">
                {locale === 'te' ? 'డెలివరీ పార్టనర్ ప్రొఫైల్' : 'Delivery Partner Profile'}
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <Input label={locale === 'te' ? 'వాహనం రకం' : 'Vehicle Type'} value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} />
                <Input label={locale === 'te' ? 'వాహనం నంబర్' : 'Vehicle Number'} value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} />
                <div>
                  <label className="block text-sm font-semibold mb-1">{locale === 'te' ? 'డ్యూటీ స్థితి' : 'Duty Status'}</label>
                  <select
                    value={dutyStatus}
                    onChange={(e) => setDutyStatus(e.target.value as 'available' | 'on_delivery' | 'offline')}
                    className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                  >
                    <option value="available">{locale === 'te' ? 'అందుబాటులో ఉన్నాను' : 'Available'}</option>
                    <option value="on_delivery">{locale === 'te' ? 'డెలివరీలో ఉన్నాను' : 'On Delivery'}</option>
                    <option value="offline">{locale === 'te' ? 'ఆఫ్‌లైన్' : 'Offline'}</option>
                  </select>
                </div>
                <Button type="submit">{locale === 'te' ? 'ప్రొఫైల్ అప్‌డేట్ చేయండి' : 'Update Profile'}</Button>
              </form>
            </Card>
          )}

          {activeTab === 'notifications' && <NotificationsPanel />}
        </>
      )}
    </DashboardShell>
  );
}

export default function DeliveryDashboardPage() {
  return (
    <RoleGuard allowedRole="delivery_agent">
      <DeliveryDashboardInner />
    </RoleGuard>
  );
}
