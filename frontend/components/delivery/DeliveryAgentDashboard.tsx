'use client';

import React, { useState, useEffect } from 'react';
import { 
  Truck, QrCode, MapPin, Phone, CheckCircle2, AlertTriangle, 
  ShieldCheck, DollarSign, Camera, Check, Navigation, Lock, 
  LayoutDashboard, Package, RefreshCw, X
} from 'lucide-react';
import { store } from '@/lib/store';
import { DeliveryTask } from '@/lib/types';

export const DeliveryAgentDashboard: React.FC = () => {
  const [tasks, setTasks] = useState<DeliveryTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<DeliveryTask | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'assigned' | 'pickup' | 'in_transit' | 'delivered' | 'earnings'>('dashboard');

  // Scanner Modal & OTP Verification States
  const [scannedQr, setScannedQr] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [proofPhotoUrl, setProofPhotoUrl] = useState('https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const update = () => {
      setTasks([...store.getDeliveryTasks()]);
    };
    update();
    return store.subscribe(update);
  }, []);

  const handleVerifyQrPickup = (task: DeliveryTask) => {
    const res = store.updateDeliveryTaskStatus(task.id, 'picked_up', scannedQr, undefined, proofPhotoUrl);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Package code verified. Status updated to Picked Up.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
      setSelectedTask(null);
      setScannedQr('');
    } else {
      setFeedbackMsg({ type: 'error', text: res.message });
    }
  };

  const handleVerifyOtpDelivery = (task: DeliveryTask) => {
    const res = store.updateDeliveryTaskStatus(task.id, 'completed', undefined, enteredOtp, proofPhotoUrl);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Customer OTP verified. Package marked as delivered.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
      setSelectedTask(null);
      setEnteredOtp('');
    } else {
      setFeedbackMsg({ type: 'error', text: res.message });
    }
  };

  const handleStartDelivery = (task: DeliveryTask) => {
    if (!window.confirm(`Start delivery to ${task.recipientName}?`)) return;
    const res = store.updateDeliveryTaskStatus(task.id, 'in_transit');
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Delivery route started. Verify the customer OTP at handoff.' });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } else {
      setFeedbackMsg({ type: 'error', text: res.message });
    }
  };

  const assignedCount = tasks.filter(task => task.status === 'assigned').length;
  const pickedUpCount = tasks.filter(task => task.status === 'picked_up').length;
  const inTransitCount = tasks.filter(task => task.status === 'in_transit').length;
  const completedCount = tasks.filter(task => task.status === 'completed').length;
  const totalEarnings = tasks.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.earnings, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
      {/* Feedback Toast */}
      {feedbackMsg && (
        <div className={`fixed top-20 right-4 z-50 text-xs px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border ${
          feedbackMsg.type === 'success' ? 'bg-emerald-900 text-white border-emerald-500' : 'bg-rose-900 text-white border-rose-500'
        }`}>
          {feedbackMsg.type === 'success' ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-5 rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-emerald-900/30">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600/30 border border-emerald-500 flex items-center justify-center">
            <Truck className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold tracking-widest uppercase border border-emerald-500/30">
              DELIVERY PARTNER WORKSPACE
            </div>
            <h1 className="font-editorial text-2xl font-bold text-white mt-0.5">Agent Vikram Singh</h1>
            <p className="text-[11px] text-stone-300">Hub 3 • Hitec City & Jubilee Hills Dispatch</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-[#2A2725] px-4 py-3 rounded-2xl border border-emerald-900/40 text-xs">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          <div>
            <span className="text-stone-400 font-medium block text-[10px]">DEMO EARNINGS · COMPLETED</span>
            <div className="font-bold text-emerald-400 text-base">₹{totalEarnings}</div>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout with Sidebar (3 cols + 9 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* DELIVERY SIDEBAR (3 Cols) */}
        <div className="lg:col-span-3 bg-white p-4 rounded-3xl border border-[#E6DEC9] space-y-2 shadow-sm text-xs font-bold">
          <div className="px-3 py-2 text-[10px] font-mono text-stone-400 uppercase tracking-widest border-b border-stone-100">
            Delivery Partner Navigation
          </div>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'dashboard' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-emerald-400" />
              <span>Delivery Dashboard</span>
            </div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono">{tasks.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('assigned')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'assigned' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-amber-500" />
              <span>Assigned Pickups</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('in_transit')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'in_transit' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-blue-500" />
              <span>In Transit Route</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('delivered')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
              activeTab === 'delivered' ? 'bg-[#1A1817] text-white shadow' : 'text-stone-700 hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Completed Deliveries</span>
            </div>
          </button>
        </div>

        {/* WORKSPACE CONTENT AREA (9 Cols) */}
        <div className="lg:col-span-9 space-y-6">
          {/* SECTION 6: TODAY'S DELIVERY METRICS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-bold">
            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">PICKUP REQUESTS</span>
              <div className="text-2xl font-bold text-stone-900">{assignedCount}</div>
              <span className="text-stone-500 text-[10px]">Awaiting package code</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">PICKED UP</span>
              <div className="text-2xl font-bold text-amber-600">{pickedUpCount}</div>
              <span className="text-stone-500 text-[10px]">Picked up</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">IN TRANSIT</span>
              <div className="text-2xl font-bold text-blue-600">{inTransitCount}</div>
              <span className="text-stone-500 text-[10px]">En route to customer</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
              <span className="text-stone-400 uppercase text-[10px]">DELIVERED</span>
              <div className="text-2xl font-bold text-emerald-700">{completedCount}</div>
              <span className="text-stone-500 text-[10px]">OTP verified</span>
            </div>
          </div>

          {/* TASK LIST */}
          <div className="bg-white p-6 rounded-3xl border border-[#E6DEC9] space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase">
                  ROUTE PLAN · DEMO DATA
                </span>
                <h3 className="font-editorial text-xl font-bold text-stone-900">Active Delivery Tasks</h3>
              </div>
            </div>

            <div className="space-y-4">
              {tasks.map((task) => (
                <div key={task.id} className="bg-[#FAF7F2] rounded-2xl border border-[#E6DEC9] p-5 space-y-4 shadow-sm hover:border-[#C5A880] transition-all">
                  <div className="flex justify-between items-center border-b border-[#E6DEC9] pb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-[#A93226]">ORDER #{task.orderNumber}</span>
                      <h4 className="font-editorial text-base font-bold text-stone-900 capitalize">
                        Task: {task.taskType.replace(/_/g, ' ')}
                      </h4>
                    </div>
                    <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                      {task.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-[#E6DEC9] space-y-1">
                      <span className="text-[10px] font-bold text-stone-400 uppercase">PICKUP FROM:</span>
                      <p className="font-bold text-stone-900">{task.senderName}</p>
                      <p className="text-[11px] text-stone-600 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#A93226]" /> {task.pickupAddress}
                      </p>
                      <p className="text-[11px] text-stone-500 font-mono"><Phone className="w-3 h-3 inline" /> {task.senderPhone}</p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-[#E6DEC9] space-y-1">
                      <span className="text-[10px] font-bold text-stone-400 uppercase">DELIVER TO:</span>
                      <p className="font-bold text-stone-900">{task.recipientName}</p>
                      <p className="text-[11px] text-stone-600 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-700" /> {task.deliveryAddress}
                      </p>
                      <p className="text-[11px] text-stone-500 font-mono"><Phone className="w-3 h-3 inline" /> {task.recipientPhone}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex justify-between items-center text-xs font-bold border-t border-[#E6DEC9]">
                    <span className="text-emerald-700 font-bold font-mono">Agent Payout: ₹{task.earnings}</span>

                    {task.status === 'assigned' && (
                      <button
                        onClick={() => { setScannedQr(''); setSelectedTask(task); }}
                        className="px-5 py-2.5 bg-[#1A1817] text-white rounded-xl shadow flex items-center gap-1.5"
                      >
                        <QrCode className="w-4 h-4 text-amber-400" /> SCAN PICKUP QR CODE
                      </button>
                    )}

                    {task.status === 'picked_up' && (
                      <button
                        onClick={() => handleStartDelivery(task)}
                        className="px-5 py-2.5 bg-emerald-700 text-white rounded-xl shadow flex items-center gap-1.5"
                      >
                        <Navigation className="w-4 h-4 text-emerald-200" /> START DELIVERY
                      </button>
                    )}

                    {task.status === 'in_transit' && (
                      <button
                        onClick={() => { setEnteredOtp(''); setSelectedTask(task); }}
                        className="px-5 py-2.5 bg-emerald-700 text-white rounded-xl shadow flex items-center gap-1.5"
                      >
                        <Lock className="w-4 h-4 text-emerald-200" /> VERIFY CUSTOMER OTP
                      </button>
                    )}

                    {task.status === 'completed' && (
                      <span className="text-emerald-800 font-bold bg-emerald-100 px-3 py-1 rounded-full">
                        ✓ Completed · Demo code confirmed
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* QR SCANNER & OTP VERIFICATION MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 border border-[#E6DEC9] space-y-4 relative shadow-2xl">
            <button onClick={() => { setSelectedTask(null); setScannedQr(''); setEnteredOtp(''); }} aria-label="Close delivery verification" className="absolute top-4 right-4 p-2 rounded-full bg-stone-200">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-editorial text-xl font-bold text-stone-900">
              {selectedTask.status === 'assigned' ? 'Scan Package QR Code' : 'Verify Customer Delivery OTP'}
            </h3>

            {selectedTask.status === 'assigned' ? (
              <div className="space-y-3 text-xs">
                <p className="text-stone-600">
                  Target QR Code: <strong className="font-mono text-stone-900">{selectedTask.packageQrCode}</strong>
                </p>

                <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-[#A93226] text-center space-y-2">
                  <QrCode className="w-12 h-12 text-[#A93226] mx-auto animate-pulse" />
                  <span className="font-bold text-stone-800 block">Demo QR check · enter the displayed code</span>
                  <input 
                    type="text" 
                    value={scannedQr}
                    onChange={(e) => setScannedQr(e.target.value)}
                    aria-label="Package pickup QR code"
                    placeholder="Enter or scan QR code string..."
                    className="w-full bg-[#FAF7F2] border border-[#E6DEC9] rounded-xl p-2.5 text-center font-mono font-bold text-stone-900"
                  />
                </div>

                <button
                  onClick={() => handleVerifyQrPickup(selectedTask)}
                  className="w-full py-3 bg-[#A93226] text-white font-bold rounded-xl shadow"
                >
                  VERIFY PICKUP & MARK COLLECTED
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-stone-600">
                  Demo only: ask <strong>{selectedTask.recipientName}</strong> for the 4-digit delivery code. The sample code is <strong className="font-mono text-emerald-700">{selectedTask.deliveryOtp}</strong>.
                </p>

                <div className="p-4 bg-white rounded-2xl border-2 border-emerald-600 text-center space-y-2">
                  <span className="font-bold text-stone-800 block">ENTER 4-DIGIT OTP</span>
                  <input 
                    type="text" 
                    maxLength={4}
                    value={enteredOtp}
                    onChange={(e) => setEnteredOtp(e.target.value)}
                    aria-label="Customer delivery OTP"
                    placeholder="e.g. 4892"
                    className="w-36 bg-[#FAF7F2] border-2 border-emerald-500 rounded-xl p-2.5 text-center font-mono font-bold text-xl text-stone-900 mx-auto block"
                  />
                </div>

                <button
                  onClick={() => handleVerifyOtpDelivery(selectedTask)}
                  className="w-full py-3 bg-emerald-700 text-white font-bold rounded-xl shadow"
                >
                  VERIFY OTP & COMPLETE DELIVERY
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
