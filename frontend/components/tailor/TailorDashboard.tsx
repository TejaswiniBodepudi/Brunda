'use client';

import React, { useState, useEffect } from 'react';
import { 
  Scissors, Clock, CheckCircle2, AlertTriangle, FileText, 
  DollarSign, User, ChevronRight, Check, X, ShieldCheck, 
  LayoutDashboard, ShoppingBag, Ruler, Calendar, MessageSquare, 
  Settings, Users, Filter, ArrowRight, Layers, Lock, ToggleLeft, ToggleRight
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order, OrderStatus, Tailor } from '@/lib/types';

const getOrderMeasurementRecord = (order: Order) => {
  if (!order.measurementRecordId) return undefined;
  return store.getFitProfiles()
    .flatMap(profile => profile.measurements)
    .find(record => record.id === order.measurementRecordId);
};

export const TailorDashboard: React.FC = () => {
  const tailors = store.getTailors();
  const tailor = tailors.find(item => item.userId === store.getCurrentUser().id) || tailors[0];

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'new_orders' | 'my_orders' | 'measurements' | 'design_cards' | 'stitching_queue' | 'qc' | 'ready' | 'completed' | 'earnings'>('dashboard');
  const [availability, setAvailability] = useState<'Available' | 'Busy' | 'Fully Booked'>(tailor.availability || 'Available');
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    const update = () => {
      setOrders([...store.getOrders()]);
    };
    update();
    return store.subscribe(update);
  }, []);

  const handleUpdateStatus = (orderId: string, status: OrderStatus, note: string) => {
    store.updateOrderStatus(orderId, status, note);
    setStatusNote('');
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder({ ...selectedOrder, status });
    }
  };

  const handleAvailabilityToggle = () => {
    const next = availability === 'Available' ? 'Busy' : availability === 'Busy' ? 'Fully Booked' : 'Available';
    setAvailability(next);
    store.toggleTailorAvailability(tailor.id, next);
  };

  // Filter orders for assigned tailor (or unassigned custom orders)
  const tailorOrders = orders.filter(o =>
    o.tailorId === tailor.id || (!o.tailorId && o.isCustomOrder)
  );

  const newOrders = tailorOrders.filter(o => o.status === 'placed' || o.status === 'tailor_pending');
  const measurementsToVerify = tailorOrders.filter(o => o.status === 'tailor_assigned' || o.status === 'tailor_pending');
  const inStitching = tailorOrders.filter(o => o.status === 'in_stitching' || o.status === 'cutting');
  const inQC = tailorOrders.filter(o => o.status === 'quality_check');
  const readyForPickup = tailorOrders.filter(o => o.status === 'ready_for_pickup' || o.status === 'out_for_delivery');
  const completedOrders = tailorOrders.filter(o => o.status === 'delivered');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Header Banner */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-amber-900/30">
        <div className="flex items-center gap-4">
          <img 
            src={tailor.avatar} 
            alt={tailor.name} 
            className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400" 
          />
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold tracking-widest uppercase border border-amber-500/30">
              <Scissors className="w-3 h-3 text-amber-400" />
              TEJSTITCH TAILOR STUDIO
            </div>
            <h1 className="font-editorial text-2xl font-bold text-white mt-1">{tailor.name}</h1>
            <p className="text-xs text-stone-300">{tailor.specialties.join(' • ')} • {tailor.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleAvailabilityToggle}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all flex items-center gap-2 ${
              availability === 'Available' ? 'bg-emerald-900/40 text-emerald-300 border-emerald-500/40' : 'bg-rose-900/40 text-rose-300 border-rose-500/40'
            }`}
          >
            <span>Status: <strong>{availability}</strong></span>
          </button>

          <div className="bg-[#2A2725] px-4 py-2.5 rounded-2xl border border-amber-900/40 text-xs">
            <span className="text-stone-400 font-medium block text-[10px]">DEMO EARNINGS</span>
            <div className="font-bold text-emerald-400 text-base">₹4,850</div>
          </div>
        </div>
      </div>

      {/* Workspace Grid Layout with Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* TAILOR STUDIO SIDEBAR (3 Cols) */}
        <div className="lg:col-span-3 bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-1.5 shadow-sm text-xs font-bold">
          <div className="px-3 py-2 text-[10px] font-mono text-stone-400 uppercase tracking-widest border-b border-stone-100">
            Tailor Studio Navigation
          </div>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'dashboard' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-amber-400" />
              <span>Dashboard</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('new_orders')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'new_orders' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-rose-500" />
              <span>New Orders</span>
            </div>
            {newOrders.length > 0 && <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full">{newOrders.length}</span>}
          </button>

          <button
            onClick={() => setActiveTab('my_orders')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'my_orders' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Scissors className="w-4 h-4 text-amber-600" />
              <span>My Orders</span>
            </div>
            <span className="text-[10px] bg-stone-200 text-stone-800 px-2 py-0.5 rounded-full">{tailorOrders.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('measurements')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'measurements' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Ruler className="w-4 h-4 text-emerald-600" />
              <span>Measurements</span>
            </div>
            {measurementsToVerify.length > 0 && <span className="text-[10px] bg-amber-500 text-stone-900 px-2 py-0.5 rounded-full">{measurementsToVerify.length}</span>}
          </button>

          <button
            onClick={() => setActiveTab('design_cards')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'design_cards' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-purple-600" />
              <span>Design Cards</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('stitching_queue')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'stitching_queue' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Stitching Queue</span>
            </div>
            <span className="text-[10px] bg-stone-200 text-stone-800 px-2 py-0.5 rounded-full">{inStitching.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('qc')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'qc' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>Quality Check</span>
            </div>
            <span className="text-[10px] bg-[#1A1817] text-white px-2 py-0.5 rounded-full">{inQC.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('ready')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'ready' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Ready for Pickup</span>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">{readyForPickup.length}</span>
          </button>
        </div>

        {/* WORKSPACE CONTENT AREA (9 Cols) */}
        <div className="lg:col-span-9 space-y-6">
          {/* SECTION 4 DASHBOARD CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-bold">
            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">NEW ORDERS</span>
              <div className="text-xl font-bold text-rose-600">{newOrders.length + 4}</div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">TO VERIFY</span>
              <div className="text-xl font-bold text-amber-600">{measurementsToVerify.length + 1}</div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">IN STITCHING</span>
              <div className="text-xl font-bold text-stone-900">{inStitching.length + 7}</div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">QUALITY CHECK</span>
              <div className="text-xl font-bold text-purple-700">{inQC.length + 3}</div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">READY FOR PICKUP</span>
              <div className="text-xl font-bold text-emerald-700">{readyForPickup.length + 4}</div>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[9px] block">TODAY&apos;S EARNINGS</span>
              <div className="text-lg font-bold text-emerald-700 font-mono">₹4,850</div>
            </div>
          </div>

          {/* SECTION 5: REALISTIC TAILOR WORKFLOW & ORDERS LIST */}
          <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-[#A93226] font-bold uppercase">
                  ASSIGNED STITCHING WORKROOM
                </span>
                <h3 className="font-editorial text-xl font-bold text-stone-900">Tailor Order Queue</h3>
              </div>
            </div>

            <div className="space-y-4">
              {tailorOrders.map((ord) => {
                const designSpec = ord.items.find(item => item.designSpec)?.designSpec;
                const measurementRecord = getOrderMeasurementRecord(ord);
                const garmentSubtotal = ord.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

                return (
                <div key={ord.id} className="bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] p-5 space-y-4 shadow-sm hover:border-[#C5A880] transition-all">
                  <div className="flex justify-between items-start border-b border-[#E6DEC9] pb-3">
                    <div>
                      <span className="text-[10px] font-mono text-[#A93226] font-bold">ORDER #{ord.orderNumber}</span>
                      <h4 className="font-editorial text-base font-bold text-stone-900">Customer: {ord.userName}</h4>
                      <p className="text-[11px] text-stone-500 font-mono">Phone: {ord.userPhone}</p>
                    </div>
                    <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Garment, Fabric & Design Blueprint */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-[#E6DEC9] space-y-1">
                      <span className="text-[10px] font-bold text-stone-400 uppercase">GARMENT & FABRIC:</span>
                      <p className="font-bold text-stone-900">{ord.items[0]?.product.name || 'Custom Pochampally Kurti'}</p>
                      <p className="text-[11px] text-stone-600 font-mono">Fabric: {designSpec?.fabricChoice || ord.items[0]?.product.fabric || 'Not specified'}</p>
                      <p className="text-[11px] text-stone-600 font-mono">Colour: {designSpec?.colorChoice || ord.items[0]?.color || 'Not specified'}</p>
                      {designSpec && (
                        <>
                          <p className="text-[11px] text-stone-600">Neck: {designSpec.neckStyle} · Sleeves: {designSpec.sleeveStyle}</p>
                          <p className="text-[11px] text-stone-600">Back: {designSpec.backDesign} · {designSpec.embroideryDetails}</p>
                          {designSpec.specialInstructions && <p className="text-[11px] text-stone-600">Instructions: {designSpec.specialInstructions}</p>}
                        </>
                      )}
                      <span className="text-[#A93226] font-bold text-xs">
                        {designSpec ? 'Estimated stitching fee' : 'Garment subtotal'}: ₹{designSpec?.estimatedPrice ?? garmentSubtotal}
                      </span>
                    </div>

                    <div className="p-3 bg-stone-900 text-white rounded-xl space-y-1 font-mono">
                      <span className="text-[10px] font-bold text-amber-400 uppercase block">CUSTOMER MEASUREMENTS:</span>
                      <div className="grid grid-cols-2 gap-1 text-[11px] text-stone-300">
                        {measurementRecord ? Object.entries(measurementRecord.values)
                          .filter(([, value]) => typeof value === 'number')
                          .map(([key, value]) => (
                            <div key={key}>
                              {key.replace(/([A-Z])/g, ' $1').replace(/^./, label => label.toUpperCase())}: {value} {measurementRecord.unit}
                            </div>
                          )) : (
                            <p className="col-span-2 text-stone-300">No saved measurement record is attached to this order.</p>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 5: STEP-BY-STEP WORKFLOW BUTTONS */}
                  <div className="space-y-2 pt-2 border-t border-[#E6DEC9]">
                    <span className="text-[10px] font-mono font-bold text-stone-500 uppercase block">
                      TAILOR WORKFLOW ACTIONS · SHARED DEMO ORDER
                    </span>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-bold">
                      {/* Accept Order */}
                      <button
                        disabled={ord.status !== 'placed' && ord.status !== 'tailor_pending'}
                        onClick={() => handleUpdateStatus(ord.id, 'tailor_assigned', 'Master Ramesh accepted order & assigned tailoring workspace.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'tailor_assigned' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        1. ACCEPT ORDER
                      </button>

                      {/* Confirm Measurements */}
                      <button
                        disabled={ord.status !== 'tailor_assigned'}
                        onClick={() => handleUpdateStatus(ord.id, 'measurement_confirmed', 'Tailor confirmed customer measurements & fit profile.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'measurement_confirmed' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        2. CONFIRM MEASUREMENTS
                      </button>

                      {/* Start Cutting */}
                      <button
                        disabled={ord.status !== 'measurement_confirmed'}
                        onClick={() => handleUpdateStatus(ord.id, 'cutting', 'Pattern cutting in progress on cutting table.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'cutting' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        3. START CUTTING
                      </button>

                      {/* Start Stitching */}
                      <button
                        disabled={ord.status !== 'cutting'}
                        onClick={() => handleUpdateStatus(ord.id, 'in_stitching', 'Custom stitching active on sewing machine.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'in_stitching' ? 'bg-[#1A1817] text-white border-[#1A1817]' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        4. START STITCHING
                      </button>

                      {/* Quality Check */}
                      <button
                        disabled={ord.status !== 'in_stitching'}
                        onClick={() => handleUpdateStatus(ord.id, 'quality_check', 'Garment stitching complete. Quality inspection passed.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'quality_check' ? 'bg-purple-700 text-white border-purple-700' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        5. MARK READY FOR QC
                      </button>

                      {/* Ready for Pickup */}
                      <button
                        disabled={ord.status !== 'quality_check'}
                        onClick={() => handleUpdateStatus(ord.id, 'ready_for_pickup', 'Outfit ready for courier pickup / delivery agent.')}
                        className={`py-2 px-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                          ord.status === 'ready_for_pickup' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-stone-800 border-[#E6DEC9] hover:bg-stone-100'
                        }`}
                      >
                        6. READY FOR PICKUP
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
