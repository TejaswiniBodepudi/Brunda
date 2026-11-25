'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Users, Store, Scissors, Truck, DollarSign, 
  TrendingUp, AlertTriangle, CheckCircle2, FileText, Settings, 
  LayoutDashboard, ShoppingBag, PieChart, BarChart3, ArrowUpRight, 
  UserCheck, UserX, RefreshCw, Layers, Eye, Edit3, Check, X,
  Ruler, Search, MessageSquare, CreditCard, Bell
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order, Boutique, Tailor, DeliveryTask, User } from '@/lib/types';

export const AdminDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [tasks, setTasks] = useState<DeliveryTask[]>([]);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'customers' | 'tailors' | 'boutiques' | 'products' | 'orders' | 'delivery' | 'payments' | 'analytics'
  >('overview');

  // Modals & Action States
  const [selectedOrderForTailor, setSelectedOrderForTailor] = useState<Order | null>(null);
  const [selectedTailorId, setSelectedTailorId] = useState<string>('tlr_1');
  const [selectedOrderForDelivery, setSelectedOrderForDelivery] = useState<Order | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('usr_del_1');
  const [inspectionOrder, setInspectionOrder] = useState<Order | null>(null);

  useEffect(() => {
    const update = () => {
      setOrders([...store.getOrders()]);
      setBoutiques([...store.getBoutiques()]);
      setTailors([...store.getTailors()]);
      setTasks([...store.getDeliveryTasks()]);
    };
    update();
    return store.subscribe(update);
  }, []);

  const totalGMV = orders.reduce((sum, o) => sum + o.totalAmount, 0) + 245000;
  const platformCommission = Math.round(totalGMV * 0.12); // 12% marketplace commission
  const activeStitchingCount = orders.filter(o => o.status === 'in_stitching' || o.status === 'placed' || o.status === 'tailor_assigned').length;

  const handleAssignTailor = () => {
    if (selectedOrderForTailor) {
      store.assignTailorToOrder(selectedOrderForTailor.id, selectedTailorId);
      setSelectedOrderForTailor(null);
    }
  };

  const handleAssignDelivery = () => {
    if (selectedOrderForDelivery) {
      store.assignDeliveryAgentToOrder(selectedOrderForDelivery.id, selectedAgentId);
      setSelectedOrderForDelivery(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Header Banner */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-purple-900/30">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-mono font-bold tracking-widest uppercase border border-purple-500/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            TEJSTITCH ADMIN CONSOLE
          </div>
          <h1 className="font-editorial text-3xl font-bold text-white">Platform Governance & Ecosystem Management</h1>
          <p className="text-xs text-stone-300 mt-1">Demo operations for the marketplace, tailor assignments, order dispatch & revenue reporting. Metrics are illustrative sample data.</p>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-mono font-bold text-stone-400 uppercase">NET PLATFORM REVENUE (12%)</span>
          <div className="text-2xl font-bold text-amber-400 font-mono">₹{platformCommission.toLocaleString()}</div>
        </div>
      </div>

      {/* Main Workspace Layout with Sidebar (3 cols + 9 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ADMIN SIDEBAR (3 Cols) */}
        <div className="lg:col-span-3 bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-1.5 shadow-sm text-xs font-bold">
          <div className="px-3 py-2 text-[10px] font-mono text-stone-400 uppercase tracking-widest border-b border-stone-100">
            Admin Management Sidebar
          </div>

          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'overview' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-purple-400" />
              <span>Overview</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'orders' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-emerald-500" />
              <span>Orders Monitor</span>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">{orders.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('tailors')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'tailors' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Scissors className="w-4 h-4 text-rose-500" />
              <span>Master Tailors</span>
            </div>
            <span className="text-[10px] bg-rose-100 text-rose-900 px-2 py-0.5 rounded-full">{tailors.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('customers')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'customers' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-blue-500" />
              <span>Customers</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('boutiques')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'boutiques' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-amber-500" />
              <span>Boutique Partners</span>
            </div>
            <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">{boutiques.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('delivery')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'delivery' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-blue-500" />
              <span>Delivery Logistics</span>
            </div>
            <span className="text-[10px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">{tasks.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'analytics' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 text-amber-500" />
              <span>AI Analytics & Reports</span>
            </div>
          </button>
        </div>

        {/* WORKSPACE CONTENT AREA (9 Cols) */}
        <div className="lg:col-span-9 space-y-6">
          {/* SECTION 7 OVERVIEW METRIC CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-bold">
            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">TOTAL CUSTOMERS</span>
              <div className="text-2xl font-bold text-stone-900">1,420</div>
              <span className="text-stone-500 text-[10px]">Active Indian Fashion Buyers</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">ACTIVE TAILORS</span>
              <div className="text-2xl font-bold text-amber-600">{tailors.length}</div>
              <span className="text-stone-500 text-[10px]">Onboarded Master Craftsmen</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">ACTIVE BOUTIQUES</span>
              <div className="text-2xl font-bold text-purple-700">{boutiques.length}</div>
              <span className="text-stone-500 text-[10px]">Storefront Partners</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">ORDERS TODAY</span>
              <div className="text-2xl font-bold text-emerald-700">{orders.length + 12}</div>
              <span className="text-stone-500 text-[10px]">₹{totalGMV.toLocaleString()} GMV</span>
            </div>
          </div>

          {/* SECTION 8: ADMIN ORDER MANAGEMENT TABLE */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-[#A93226] font-bold uppercase">
                    ECOSYSTEM ORDER DISPATCH
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900">All System Orders</h3>
                </div>
              </div>

              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-[10px] font-mono uppercase text-stone-500 bg-[#FAF7F2]">
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Product</th>
                      <th className="p-3">Assigned Tailor</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {orders.map((ord) => {
                      const assignedTailor = tailors.find(t => t.id === ord.tailorId);
                      return (
                        <tr key={ord.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                          <td className="p-3 font-mono font-bold text-[#A93226]">{ord.orderNumber}</td>
                          <td className="p-3 font-bold text-stone-900">{ord.userName}</td>
                          <td className="p-3 text-stone-700">{ord.items[0]?.product.name || 'Custom Garment'}</td>
                          <td className="p-3">
                            {assignedTailor ? (
                              <span className="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full text-[10px]">
                                {assignedTailor.name}
                              </span>
                            ) : (
                              <span className="bg-rose-100 text-rose-900 font-bold px-2 py-0.5 rounded-full text-[10px]">
                                Tailor Unassigned
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-bold font-mono">₹{ord.totalAmount}</td>
                          <td className="p-3">
                            <span className="bg-stone-200 text-stone-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                              {ord.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-1">
                            <button
                              onClick={() => setSelectedOrderForTailor(ord)}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] rounded-lg shadow"
                            >
                              Assign Tailor
                            </button>
                            <button
                              onClick={() => setSelectedOrderForDelivery(ord)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] rounded-lg shadow"
                            >
                              Assign Courier
                            </button>
                            <button
                              onClick={() => setInspectionOrder(ord)}
                              className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-white font-bold text-[10px] rounded-lg shadow"
                            >
                              Inspect Specs
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 9: ADMIN TAILOR MANAGEMENT */}
          {(activeTab === 'overview' || activeTab === 'tailors') && (
            <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-purple-700 font-bold uppercase">
                    CRAFTSMEN GOVERNANCE
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900">Master Tailor Network</h3>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {tailors.map((t) => (
                  <div key={t.id} className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={t.avatar} alt={t.name} className="w-12 h-12 rounded-2xl object-cover border" />
                        <div>
                          <h4 className="font-bold text-stone-900 text-sm">{t.name}</h4>
                          <p className="text-[11px] text-stone-500">{t.location} • Rating {t.rating}★</p>
                        </div>
                      </div>
                      <span className="bg-emerald-100 text-emerald-900 font-bold px-2.5 py-1 rounded-full text-[10px]">
                        Active & Approved
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2.5 bg-white rounded-xl text-[11px] font-mono border">
                      <div>Specialization: Blouses, Zardozi</div>
                      <div>Active Orders: 8</div>
                      <div>Completed: {t.completedOrdersCount}</div>
                      <div>Turnaround: {t.turnaroundTime}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 10: ADMIN CUSTOMER MANAGEMENT */}
          {activeTab === 'customers' && (
            <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <h3 className="font-editorial text-xl font-bold text-stone-900">Platform Customers</h3>
              <div className="p-4 bg-[#FAF7F2] rounded-2xl text-xs space-y-2 font-mono">
                <p>Customer Name: Ananya Sharma (+91 98765 43210)</p>
                <p>Location: Jubilee Hills, Hyderabad</p>
                <p>Total Orders Placed: {orders.length}</p>
                <p>Total Spending: ₹{orders.reduce((sum, o) => sum + o.totalAmount, 0).toLocaleString()}</p>
                <p>Assigned Preferred Tailor: Master Ramesh Tailors</p>
              </div>
            </div>
          )}

          {/* SECTION 11: ADMIN BOUTIQUE MANAGEMENT */}
          {activeTab === 'boutiques' && (
            <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <h3 className="font-editorial text-xl font-bold text-stone-900">Boutique Storefront Partners</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {boutiques.map(b => (
                  <div key={b.id} className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={b.logo} alt={b.name} className="w-12 h-12 rounded-2xl object-cover border" />
                      <div>
                        <h4 className="font-bold text-stone-900 text-sm">{b.name}</h4>
                        <p className="text-[11px] text-stone-500">{b.location} • Rating {b.rating}★</p>
                      </div>
                    </div>
                    <span className="bg-emerald-100 text-emerald-900 font-bold px-2.5 py-1 rounded-full text-[10px]">
                      Verified Listing
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ASSIGN TAILOR MODAL */}
      {selectedOrderForTailor && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 border border-[#E6DEC9] space-y-4">
            <h3 className="font-editorial text-xl font-bold text-stone-900">
              Assign Master Tailor to Order #{selectedOrderForTailor.orderNumber}
            </h3>

            <div className="space-y-3 text-xs">
              <label className="block font-bold text-stone-700">SELECT MASTER TAILOR FROM NETWORK</label>
              <select
                value={selectedTailorId}
                onChange={(e) => setSelectedTailorId(e.target.value)}
                className="w-full bg-white border border-[#E6DEC9] rounded-xl p-3 font-bold text-stone-900"
              >
                {tailors.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.location} • {t.specialties[0]})
                  </option>
                ))}
              </select>

              <button
                onClick={handleAssignTailor}
                className="w-full py-3 bg-[#A93226] hover:bg-[#8E281F] text-white font-bold rounded-xl shadow"
              >
                CONFIRM TAILOR ASSIGNMENT
              </button>

              <button
                onClick={() => setSelectedOrderForTailor(null)}
                className="w-full py-2 text-stone-500 font-bold hover:underline text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN COURIER MODAL */}
      {selectedOrderForDelivery && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 border border-[#E6DEC9] space-y-4">
            <h3 className="font-editorial text-xl font-bold text-stone-900">
              Assign Delivery Agent to Order #{selectedOrderForDelivery.orderNumber}
            </h3>

            <div className="space-y-3 text-xs">
              <label className="block font-bold text-stone-700">SELECT DELIVERY AGENT</label>
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full bg-white border border-[#E6DEC9] rounded-xl p-3 font-bold text-stone-900"
              >
                <option value="usr_del_1">Agent Vikram Singh (Hub 3 • Hitec City & Jubilee Hills)</option>
              </select>

              <button
                onClick={handleAssignDelivery}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow"
              >
                CONFIRM DISPATCH ASSIGNMENT
              </button>

              <button
                onClick={() => setSelectedOrderForDelivery(null)}
                className="w-full py-2 text-stone-500 font-bold hover:underline text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT SPECS MODAL */}
      {inspectionOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-xl w-full rounded-3xl p-6 border border-[#E6DEC9] space-y-4 relative">
            <button onClick={() => setInspectionOrder(null)} className="absolute top-4 right-4 p-2 rounded-full bg-stone-200">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-editorial text-xl font-bold text-stone-900">
              Order Specs Inspection #{inspectionOrder.orderNumber}
            </h3>

            <div className="p-4 bg-white rounded-2xl border text-xs space-y-2 font-mono">
              <div>Customer: {inspectionOrder.userName} ({inspectionOrder.userPhone})</div>
              <div>Shipping Address: {inspectionOrder.shippingAddress}</div>
              <div>Garment: {inspectionOrder.items[0]?.product.name || 'Custom Saree Blouse'}</div>
              <div>Price Total: ₹{inspectionOrder.totalAmount}</div>
              <div className="pt-2 border-t font-bold text-amber-800">
                Verified Fit: Bust 34.5&quot; | Waist 28&quot; | Sleeve 10&quot; | Length 15&quot;
              </div>
            </div>

            <button onClick={() => setInspectionOrder(null)} className="w-full py-2.5 bg-[#1A1817] text-white font-bold text-xs rounded-xl">
              Close Window
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
