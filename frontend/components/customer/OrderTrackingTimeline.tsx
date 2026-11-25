'use client';

import React, { useState } from 'react';
import { 
  Package, Truck, CheckCircle2, Clock, MapPin, QrCode, 
  RotateCcw, AlertCircle, ShieldCheck, Scissors, Star 
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order, OrderStatus } from '@/lib/types';

interface OrderTrackingTimelineProps {
  order: Order;
  onOpenAlterationFlow: (order: Order) => void;
}

export const OrderTrackingTimeline: React.FC<OrderTrackingTimelineProps> = ({
  order,
  onOpenAlterationFlow
}) => {
  const [fitRating, setFitRating] = useState<'perfect' | 'minor' | 'major' | null>(null);

  return (
    <div className="bg-white rounded-3xl border border-[#E6DEC9] p-6 shadow-fashion space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#E6DEC9] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#A93226]">ORDER #{order.orderNumber}</span>
            <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
              {order.paymentStatus === 'demo' ? 'Demo · no charge' : `${order.paymentStatus} via ${order.paymentMethod}`}
            </span>
          </div>
          <h2 className="font-editorial text-xl font-bold text-stone-900 mt-1">Order Status & Timeline</h2>
        </div>

        {/* Package QR Code Badge */}
        <div className="flex items-center gap-3 bg-[#FAF7F2] p-2.5 rounded-2xl border border-[#E6DEC9]">
          <img src={order.qrCodeUrl} alt="Package QR Code" className="w-12 h-12 rounded" />
          <div className="text-[11px]">
            <span className="font-bold text-stone-800 block">Package QR Code</span>
            <span className="text-stone-500 font-mono">Scan for Agent Pickup</span>
          </div>
        </div>
      </div>

      {/* TIMELINE STEP LIST */}
      <div className="space-y-6 relative pl-6 border-l-2 border-[#E6DEC9] ml-3">
        {order.trackingTimeline.map((step, idx) => {
          const isCurrent = order.status === step.step;
          return (
            <div key={idx} className="relative group">
              {/* Dot */}
              <div className={`absolute -left-[31px] top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step.completed 
                  ? 'bg-emerald-600 text-white shadow' 
                  : isCurrent 
                  ? 'bg-amber-500 text-white animate-ping' 
                  : 'bg-stone-200 text-stone-500'
              }`}>
                {step.completed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className={`text-xs font-bold ${step.completed ? 'text-stone-900' : 'text-stone-400'}`}>
                    {step.title}
                  </h4>
                  <span className="text-[10px] text-stone-400 font-mono">{step.timestamp}</span>
                </div>
                <p className="text-xs text-stone-600">{step.description}</p>

                {/* Proof image if present */}
                {step.proofImageUrl && (
                  <div className="pt-2">
                    <span className="text-[10px] font-bold text-stone-500 block mb-1">Agent Proof of Pickup:</span>
                    <img src={step.proofImageUrl} alt="Pickup Proof" className="w-24 h-24 object-cover rounded-xl border border-stone-300" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* SECTION 30: FIT FEEDBACK & ALTERATION ACTIONS */}
      <div className="pt-4 border-t border-[#E6DEC9] bg-[#FAF7F2] p-5 rounded-2xl space-y-3">
        <h4 className="font-editorial text-sm font-bold text-stone-900 flex items-center gap-1.5">
          <Scissors className="w-4 h-4 text-[#A93226]" />
          How does your garment fit? (Tejstitch Guarantee)
        </h4>

        <div className="grid grid-cols-3 gap-3 text-xs font-bold">
          <button
            onClick={() => setFitRating('perfect')}
            className={`py-2.5 rounded-xl border-2 transition-all ${
              fitRating === 'perfect' ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-stone-200 bg-white text-stone-700'
            }`}
          >
            Perfect Fit!
          </button>
          <button
            onClick={() => { setFitRating('minor'); onOpenAlterationFlow(order); }}
            className={`py-2.5 rounded-xl border-2 transition-all ${
              fitRating === 'minor' ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-stone-200 bg-white text-stone-700'
            }`}
          >
            Minor Adjustment Needed
          </button>
          <button
            onClick={() => { setFitRating('major'); onOpenAlterationFlow(order); }}
            className={`py-2.5 rounded-xl border-2 transition-all ${
              fitRating === 'major' ? 'border-rose-600 bg-rose-50 text-rose-900' : 'border-stone-200 bg-white text-stone-700'
            }`}
          >
            Major Issue / Redo
          </button>
        </div>

        {fitRating === 'perfect' && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center justify-between">
            <span>Great! We have saved these measurements to your default Fit Profile for 1-Click Reorder!</span>
            <button className="px-3 py-1 bg-emerald-700 text-white font-bold rounded-lg text-[10px]">
              Leave Master Tailor Review
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
