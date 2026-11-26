'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Home,
  Package,
  Plus,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  createBoutiqueProduct,
  deleteBoutiqueProduct,
  fetchBoutiqueOverview,
  fetchBoutiqueProducts,
  fetchBoutiqueSelfProfile,
  fetchOrders,
  OrderRecord,
  transitionOrderStatus,
  updateBoutiqueProduct,
  updateBoutiqueSelfProfile,
  updateBoutiqueVariantStock,
  uploadImageFile,
} from '@/lib/api/dashboards';
import { fetchCategories, ProductItem, ServiceCategory } from '@/lib/api/catalog';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { DashboardNavItem, DashboardShell } from '@/components/dashboard/DashboardShell';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyStateCard, ErrorStateCard, LoadingSkeletonGrid } from '@/components/ui/StateViews';

function BoutiqueDashboardInner() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof fetchBoutiqueOverview>> | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof fetchBoutiqueSelfProfile>> | null>(null);

  // Add Product form
  const [pName, setPName] = useState('');
  const [pNameTe, setPNameTe] = useState('');
  const [pCat, setPCat] = useState('');
  const [pPrice, setPPrice] = useState('1450');
  const [pCompare, setPCompare] = useState('');
  const [pFabric, setPFabric] = useState('Mangalagiri Cotton');
  const [pDesc, setPDesc] = useState('');
  const [pSize, setPSize] = useState('M');
  const [pColor, setPColor] = useState('Deep Wine');
  const [pStock, setPStock] = useState('10');
  const [pReady, setPReady] = useState(true);
  const [pCustom, setPCustom] = useState(true);
  const [pImages, setPImages] = useState<string[]>([]);

  // Boutique profile form
  const [bName, setBName] = useState('');
  const [bAddr, setBAddr] = useState('');
  const [bHours, setBHours] = useState('');
  const [bPhone, setBPhone] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, prods, ords, cats, prof] = await Promise.all([
        fetchBoutiqueOverview(),
        fetchBoutiqueProducts(),
        fetchOrders(),
        fetchCategories(),
        fetchBoutiqueSelfProfile(),
      ]);
      setOverview(ov);
      setProducts(prods);
      setOrders(ords);
      setCategories(cats);
      if (cats[0]) setPCat((prev) => prev || cats[0].id);
      setProfile(prof);
      setBName(prof.business_name);
      setBAddr(prof.address_line);
      setBHours(prof.opening_hours);
      setBPhone(prof.contact_phone);
    } catch {
      setError('Could not load Boutique dashboard.');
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

  const handleUploadProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setPImages((prev) => [...prev, url]);
      showNotice('Product image uploaded.');
    } catch {
      showNotice('Image upload failed. Use JPEG/PNG/WEBP under 5 MB.');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pCat) return;
    await createBoutiqueProduct({
      category: pCat,
      name: pName,
      name_te: pNameTe,
      description: pDesc,
      fabric: pFabric,
      price_inr: pPrice,
      compare_at_price_inr: pCompare || null,
      ready_to_wear: pReady,
      supports_custom_stitch: pCustom,
      city: profile?.city || 'Guntur',
      variants: [{ size: pSize, color_name: pColor, color_hex: '#641E36', stock_quantity: Number(pStock) || 0 }],
      images: pImages.map((url, idx) => ({ image_url: url, is_primary: idx === 0, sort_order: idx })),
    });
    setPName('');
    setPNameTe('');
    setPDesc('');
    setPImages([]);
    showNotice('Product created in your boutique catalogue.');
    await loadAll();
  };

  const handleToggleProductActive = async (prod: ProductItem & { is_active?: boolean }) => {
    await updateBoutiqueProduct(prod.id, { is_active: !(prod.is_active ?? true) });
    showNotice('Product status updated.');
    await loadAll();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateBoutiqueSelfProfile({
      business_name: bName,
      address_line: bAddr,
      opening_hours: bHours,
      contact_phone: bPhone,
    });
    showNotice('Boutique profile updated.');
    await loadAll();
  };

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: t.dashboards.overview, icon: Home },
    { key: 'products', label: t.dashboards.products, icon: Package, badgeCount: products.length },
    { key: 'orders', label: t.dashboards.myOrders, icon: ClipboardList, badgeCount: overview?.new_orders_count },
    { key: 'profile', label: t.dashboards.profile, icon: Store },
    { key: 'notifications', label: t.dashboards.notifications, icon: Bell },
  ];

  return (
    <DashboardShell
      title={locale === 'te' ? 'బొటిక్ పార్టనర్ స్టూడియో' : 'Boutique Partner Dashboard'}
      subtitle={profile?.business_name || 'Inventory & Orders'}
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
        <LoadingSkeletonGrid count={3} />
      ) : error ? (
        <ErrorStateCard title="Boutique Error" message={error} onRetry={loadAll} retryLabel={t.network.retry} />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'మొత్తం ఉత్పత్తులు' : 'Total Products'}</span>
                  <p className="text-2xl font-bold text-tejstitch-wine">{overview?.total_products ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'సక్రియ ఉత్పత్తులు' : 'Active Products'}</span>
                  <p className="text-2xl font-bold text-emerald-700">{overview?.active_products ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'స్టాక్ అయిపోయినవి' : 'Out of Stock'}</span>
                  <p className="text-2xl font-bold text-amber-700">{overview?.out_of_stock_products ?? 0}</p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'కొత్త / ప్రాసెసింగ్ ఆర్డర్లు' : 'New / Processing Orders'}</span>
                  <p className="text-2xl font-bold text-tejstitch-charcoal">
                    {(overview?.new_orders_count ?? 0) + (overview?.processing_orders_count ?? 0)}
                  </p>
                </Card>
                <Card className="p-4 bg-white">
                  <span className="text-xs text-stone-500">{locale === 'te' ? 'పూర్తయిన విక్రయాలు' : 'Completed Sales'}</span>
                  <p className="text-2xl font-bold text-tejstitch-wine">₹{overview?.total_sales_inr ?? '0.00'}</p>
                </Card>
              </div>

              <Card className="p-6 bg-white flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                    {locale === 'te' ? 'బొటిక్ ధృవీకరణ స్థితి' : 'Verification Status'}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {locale === 'te'
                      ? 'ధృవీకరించబడిన బొటిక్‌లు మాత్రమే TEJSTITCH మార్కెట్‌లో పబ్లిక్‌గా కనిపిస్తాయి.'
                      : 'Only verified boutiques appear publicly in TEJSTITCH discovery.'}
                  </p>
                </div>
                <Badge variant={overview?.verification_status === 'verified' ? 'success' : 'neutral'}>
                  {overview?.verification_status || 'pending'}
                </Badge>
              </Card>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-6 bg-white space-y-4">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'కొత్త ఉత్పత్తిని జోడించండి' : 'Add New Product'}
                </h2>
                <form onSubmit={handleCreateProduct} className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold mb-1">
                      {locale === 'te' ? 'విభాగం' : 'Category'}
                    </label>
                    <select
                      value={pCat}
                      onChange={(e) => setPCat(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-tejstitch-beige px-3 text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {locale === 'te' && c.name_te ? c.name_te : c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input label={locale === 'te' ? 'ఉత్పత్తి పేరు (English)' : 'Product Name'} value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Mangalagiri Cotton Kurti" />
                  <Input label={locale === 'te' ? 'ఉత్పత్తి పేరు (తెలుగు)' : 'Product Name (Telugu)'} value={pNameTe} onChange={(e) => setPNameTe(e.target.value)} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label={locale === 'te' ? 'ధర (₹)' : 'Price (₹)'} type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} />
                    <Input label={locale === 'te' ? 'MRP ధర (₹)' : 'MRP / Compare (₹)'} type="number" value={pCompare} onChange={(e) => setPCompare(e.target.value)} />
                  </div>
                  <Input label={locale === 'te' ? 'ఫ్యాబ్రిక్' : 'Fabric'} value={pFabric} onChange={(e) => setPFabric(e.target.value)} />
                  <div className="grid grid-cols-3 gap-2">
                    <Input label={locale === 'te' ? 'సైజు' : 'Size'} value={pSize} onChange={(e) => setPSize(e.target.value)} />
                    <Input label={locale === 'te' ? 'రంగు' : 'Color'} value={pColor} onChange={(e) => setPColor(e.target.value)} />
                    <Input label={locale === 'te' ? 'స్టాక్' : 'Stock'} type="number" value={pStock} onChange={(e) => setPStock(e.target.value)} />
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={pReady} onChange={(e) => setPReady(e.target.checked)} />
                      {locale === 'te' ? 'రెడీ-టు-వేర్' : 'Ready-to-Wear'}
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={pCustom} onChange={(e) => setPCustom(e.target.checked)} />
                      {locale === 'te' ? 'కస్టమ్ కుట్టు అందుబాటులో' : 'Custom Stitchable'}
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder={locale === 'te' ? 'ఉత్పత్తి వివరాలు...' : 'Product description...'}
                    className="w-full rounded-xl border border-tejstitch-beige p-3 text-sm"
                  />
                  <label className="inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl border border-tejstitch-wine text-tejstitch-wine text-xs font-semibold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{locale === 'te' ? 'ఉత్పత్తి ఫోటో అప్‌లోడ్' : 'Upload Product Image'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUploadProductImage} />
                  </label>
                  {pImages.length > 0 && (
                    <div className="flex gap-2">
                      {pImages.map((u, idx) => (
                        <img key={idx} src={u} alt="Preview" className="h-12 w-12 rounded-lg object-cover border" />
                      ))}
                    </div>
                  )}
                  <Button type="submit" className="w-full">
                    <Plus className="w-4 h-4" />
                    {locale === 'te' ? 'ఉత్పత్తిని ప్రచురించండి' : 'Publish Product'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-editorial text-xl font-bold text-tejstitch-wine">
                  {locale === 'te' ? 'మీ బొటిక్ ఇన్వెంటరీ' : 'Your Boutique Inventory'}
                </h2>
                {products.length === 0 ? (
                  <EmptyStateCard
                    title={locale === 'te' ? 'ఇంకా ఉత్పత్తులు లేవు' : 'No products yet'}
                    body={locale === 'te' ? 'మీ మొదటి చీర, కుర్తీ లేదా బ్లౌజ్ ఫ్యాబ్రిక్‌ను ఎడమవైపు నుండి జోడించండి.' : 'Add your first saree, kurti, or blouse fabric on the left.'}
                  />
                ) : (
                  products.map((prod) => (
                    <Card key={prod.id} className="p-4 bg-white space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-base text-tejstitch-charcoal">
                              {locale === 'te' && prod.name_te ? prod.name_te : prod.name}
                            </p>
                            <Badge variant={prod.is_active ? 'success' : 'neutral'}>
                              {prod.is_active ? (locale === 'te' ? 'సక్రియం' : 'Active') : (locale === 'te' ? 'నిలిపివేయబడింది' : 'Archived')}
                            </Badge>
                          </div>
                          <p className="text-xs text-stone-500">
                            ₹{prod.price_inr} • {prod.fabric} • {locale === 'te' ? 'మొత్తం స్టాక్' : 'Total Stock'}:{' '}
                            {prod.variants.reduce((acc, v) => acc + v.stock_quantity, 0)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleToggleProductActive(prod)}>
                            {locale === 'te' ? 'స్థితి మార్చండి' : 'Archive / Toggle'}
                          </Button>
                          <button
                            type="button"
                            aria-label="Delete product"
                            onClick={async () => {
                              await deleteBoutiqueProduct(prod.id);
                              showNotice('Product deleted.');
                              await loadAll();
                            }}
                            className="p-2 text-stone-400 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {prod.variants.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-tejstitch-beige/70">
                          {prod.variants.map((v) => (
                            <div
                              key={v.id}
                              className="inline-flex items-center gap-2 rounded-xl bg-tejstitch-cream px-2.5 py-1.5 text-xs border border-tejstitch-beige"
                            >
                              <span className="font-semibold">
                                {v.size} • {v.color_name}
                              </span>
                              <button
                                type="button"
                                aria-label={`Decrease stock for ${v.size}`}
                                onClick={async () => {
                                  await updateBoutiqueVariantStock(prod.id, v.id, Math.max(0, v.stock_quantity - 1));
                                  await loadAll();
                                }}
                                className="h-6 w-6 rounded-md bg-white border border-tejstitch-beige font-bold hover:bg-tejstitch-beige/50"
                              >
                                -
                              </button>
                              <span className="font-bold min-w-[18px] text-center">{v.stock_quantity}</span>
                              <button
                                type="button"
                                aria-label={`Increase stock for ${v.size}`}
                                onClick={async () => {
                                  await updateBoutiqueVariantStock(prod.id, v.id, v.stock_quantity + 1);
                                  await loadAll();
                                }}
                                className="h-6 w-6 rounded-md bg-white border border-tejstitch-beige font-bold hover:bg-tejstitch-beige/50"
                              >
                                +
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">Boutique Orders</h2>
              {orders.length === 0 ? (
                <EmptyStateCard title="No boutique orders yet" body="Customer boutique orders will appear here." />
              ) : (
                orders.map((ord) => (
                  <Card key={ord.id} className="p-5 bg-white flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-tejstitch-wine">{ord.order_number}</span>
                        <Badge variant="wine">{ord.status.replace(/_/g, ' ')}</Badge>
                      </div>
                      <p className="text-sm text-stone-600">Customer: {ord.customer_name} • ₹{ord.total_inr}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {['pending_payment', 'payment_failed'].includes(ord.status) && (
                        <Badge variant="neutral">Awaiting Customer Payment</Badge>
                      )}
                      {['placed', 'payment_confirmed', 'payment_verified'].includes(ord.status) && (
                        <Button size="sm" onClick={async () => { await transitionOrderStatus(ord.id, 'order_confirmed'); await loadAll(); }}>
                          Confirm Order
                        </Button>
                      )}
                      {['order_confirmed', 'accepted'].includes(ord.status) && (
                        <Button size="sm" variant="secondary" onClick={async () => { await transitionOrderStatus(ord.id, 'processing'); await loadAll(); }}>
                          Start Processing
                        </Button>
                      )}
                      {['order_confirmed', 'accepted', 'processing'].includes(ord.status) && (
                        <Button size="sm" onClick={async () => { await transitionOrderStatus(ord.id, 'ready_for_pickup'); await loadAll(); }}>
                          Ready for Pickup
                        </Button>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <Card className="max-w-2xl p-6 bg-white space-y-4">
              <h2 className="font-editorial text-2xl font-bold text-tejstitch-wine">Boutique Profile</h2>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <Input label="Business Name" value={bName} onChange={(e) => setBName(e.target.value)} />
                <Input label="Store Address" value={bAddr} onChange={(e) => setBAddr(e.target.value)} />
                <Input label="Opening Hours" value={bHours} onChange={(e) => setBHours(e.target.value)} />
                <Input label="Contact Phone" value={bPhone} onChange={(e) => setBPhone(e.target.value)} />
                <Button type="submit">Save Boutique Details</Button>
              </form>
            </Card>
          )}

          {activeTab === 'notifications' && <NotificationsPanel />}
        </>
      )}
    </DashboardShell>
  );
}

export default function BoutiqueDashboardPage() {
  return (
    <RoleGuard allowedRole="boutique">
      <BoutiqueDashboardInner />
    </RoleGuard>
  );
}
