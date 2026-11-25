'use client';

import React, { useState } from 'react';
import { 
  X, RotateCcw, Scissors, Upload, Check, AlertCircle, Truck 
} from 'lucide-react';
import { store } from '@/lib/store';
import { Order } from '@/lib/types';

interface AlterationFlowModalProps {
  order: Order;
  onClose: () => void;
}

export const AlterationFlowModal: React.FC<AlterationFlowModalProps> = ({ order, onClose }) => {
  const [issueTypes, setIssueTypes] = useState<string[]>(['too_tight']);
  const [details, setDetails] = useState('Bust seam feels slightly tight by 0.5 inches around underarm area.');
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const toggleIssue = (issue: string) => {
    if (issueTypes.includes(issue)) {
      setIssueTypes(issueTypes.filter(i => i !== issue));
    } else {
      setIssueTypes([...issueTypes, issue]);
    }
  };

  const handleSubmitAlteration = () => {
    store.createAlterationRequest({
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.userId,
      tailorId: order.tailorId || 'tlr_1',
      fitRating: issueTypes.length > 2 ? 'major_issue' : 'minor_adjustment',
      issueTypes,
      details,
      photos,
      pickupAddress: order.shippingAddress
    });

    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-[#FAF7F2] w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl border border-[#E6DEC9] relative p-6 space-y-5">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="border-b border-[#E6DEC9] pb-3">
          <span className="text-[10px] font-mono uppercase text-[#A93226] font-bold tracking-wider">
            TEJSTITCH FIT GUARANTEE
          </span>
          <h2 className="font-editorial text-2xl font-bold text-stone-900">Request Free Alteration</h2>
          <p className="text-xs text-stone-600 mt-0.5">Order #{order.orderNumber} • Linked to Master Tailor Ramesh</p>
        </div>

        {submitted ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
            <Check className="w-12 h-12 text-emerald-600 mx-auto" />
            <h3 className="font-editorial text-xl font-bold text-emerald-900">Alteration Request Submitted!</h3>
            <p className="text-xs text-emerald-800">
              Delivery Partner Vikram has been scheduled to pick up the garment from your address. Master Tailor Ramesh will perform adjustments free of charge.
            </p>
            <button 
              onClick={onClose}
              className="px-6 py-2.5 bg-emerald-800 text-white font-bold rounded-xl text-xs"
            >
              Done & Track Alteration Status
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-stone-800 mb-2">WHAT NEEDS ADJUSTMENT?</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'too_tight', label: 'Too Tight at Seams' },
                  { id: 'too_loose', label: 'Too Loose / Baggy' },
                  { id: 'length_too_long', label: 'Garment Length Too Long' },
                  { id: 'length_too_short', label: 'Length Too Short' },
                  { id: 'sleeve_fit', label: 'Sleeve Fit Issue' },
                  { id: 'neck_dip', label: 'Neck Depth Adjustment' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleIssue(item.id)}
                    className={`p-2.5 rounded-xl border text-left font-semibold transition-all ${
                      issueTypes.includes(item.id) ? 'border-[#A93226] bg-rose-50 text-[#A93226]' : 'border-stone-200 bg-white text-stone-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-stone-800 mb-1">SPECIFIC ALTERATION INSTRUCTIONS</label>
              <textarea 
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe exact inches or fit preferences..."
                className="w-full bg-white border border-[#E6DEC9] rounded-xl p-2.5 text-stone-900 font-medium"
              />
            </div>

            <div className="p-3 bg-stone-100 rounded-xl flex items-center justify-between text-stone-700">
              <span>Doorstep Pickup Address: <strong>{order.shippingAddress}</strong></span>
              <Truck className="w-4 h-4 text-emerald-700" />
            </div>

            <button
              onClick={handleSubmitAlteration}
              className="w-full py-3 bg-[#A93226] hover:bg-[#8E281F] text-white font-bold rounded-xl shadow-lg transition-all"
            >
              CONFIRM ALTERATION PICKUP (FREE)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
