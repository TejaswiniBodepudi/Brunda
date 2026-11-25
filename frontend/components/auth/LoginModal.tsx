'use client';

import React, { useState } from 'react';
import { 
  X as XIcon, User as UserIcon, Store as StoreIcon, 
  Scissors as ScissorsIcon, Truck as TruckIcon, ShieldCheck as ShieldIcon, 
  Sparkles as SparklesIcon
} from 'lucide-react';
import { UserRole } from '@/lib/types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRole: (role: UserRole) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSelectRole
}) => {
  if (!isOpen) return null;

  const handleQuickDemoLogin = (role: UserRole) => {
    onSelectRole(role);
    onClose();
  };

  const demoRoles: Array<{ role: UserRole; label: string; account: string; icon: typeof UserIcon; style: string }> = [
    { role: 'customer', label: 'Customer', account: 'Ananya Sharma', icon: UserIcon, style: 'text-[#A93226] hover:border-[#A93226] hover:bg-rose-50' },
    { role: 'tailor', label: 'Tailor', account: 'Master Ramesh', icon: ScissorsIcon, style: 'text-amber-700 hover:border-amber-600 hover:bg-amber-50' },
    { role: 'delivery_agent', label: 'Delivery Agent', account: 'Vikram Singh', icon: TruckIcon, style: 'text-emerald-700 hover:border-emerald-600 hover:bg-emerald-50' },
    { role: 'admin', label: 'Admin', account: 'TejStitch HQ', icon: ShieldIcon, style: 'text-purple-700 hover:border-purple-600 hover:bg-purple-50' },
    { role: 'boutique', label: 'Boutique Partner', account: 'Zari & Silk Studio', icon: StoreIcon, style: 'text-indigo-700 hover:border-indigo-600 hover:bg-indigo-50' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="demo-portal-title">
      <div className="bg-[#FAF7F2] max-h-[90vh] overflow-y-auto max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-[#E6DEC9] shadow-2xl space-y-6 relative animate-in fade-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          aria-label="Close demo access"
          className="absolute top-5 right-5 p-2 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-700 transition-colors"
        >
          <XIcon className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#1A1817] text-amber-300 text-[11px] font-mono font-bold tracking-widest uppercase">
            <SparklesIcon className="w-3.5 h-3.5 text-amber-400" />
            TEJSTITCH DEMO PORTAL
          </div>
          <h2 id="demo-portal-title" className="font-editorial text-3xl font-bold text-stone-900">
            Welcome back to your fashion journey.
          </h2>
          <p className="text-xs text-stone-600 max-w-md mx-auto">
            Choose a demo persona to explore its dedicated TejStitch workspace and workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
          {demoRoles.map(({ role, label, account, icon: Icon, style }) => (
            <button
              key={role}
              onClick={() => handleQuickDemoLogin(role)}
              className={`min-h-20 p-4 bg-white border border-[#E6DEC9] rounded-2xl flex items-center gap-3 text-left shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A93226] ${style}`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-stone-900">
                {label}
                <span className="block text-[10px] font-normal text-stone-500 mt-1">{account}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="text-[11px] text-stone-600 bg-[#F2ECE1] border border-[#E6DEC9] rounded-xl px-4 py-3">
          Demo mode only: selecting a persona switches the local prototype workspace. No real authentication, account creation, or access protection is provided.
        </p>
      </div>
    </div>
  );
};
