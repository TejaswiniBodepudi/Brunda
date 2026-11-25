'use client';

import React, { useState, useEffect } from 'react';
import { 
  User, Scissors, Check, Edit, Plus, Star, ShieldCheck, Clock, RefreshCw 
} from 'lucide-react';
import { store } from '@/lib/store';
import { FitProfile } from '@/lib/types';

export const FitProfileView: React.FC = () => {
  const [profiles, setProfiles] = useState<FitProfile[]>([]);
  const currentUser = store.getCurrentUser();

  useEffect(() => {
    const update = () => setProfiles([...store.getFitProfiles()]);
    update();
    return store.subscribe(update);
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-20">
      {/* Header */}
      <div className="bg-[#1A1817] text-[#FAF7F2] p-6 rounded-3xl shadow-xl flex justify-between items-center">
        <div className="flex items-center gap-4">
          <img src={currentUser.avatar} alt={currentUser.name} className="w-16 h-16 rounded-full object-cover border-2 border-amber-400" />
          <div>
            <span className="text-[10px] font-mono text-amber-300 uppercase tracking-widest font-bold">
              DIGITAL FIT PROFILE
            </span>
            <h1 className="font-editorial text-2xl font-bold text-white">{currentUser.name}</h1>
            <p className="text-xs text-stone-300">{currentUser.city} • Saved Fit Profiles ({profiles.length})</p>
          </div>
        </div>
      </div>

      {/* PROFILES LIST */}
      <div className="space-y-4">
        {profiles.map((profile) => (
          <div key={profile.id} className="bg-white rounded-2xl border border-[#E6DEC9] p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-start border-b border-stone-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded uppercase">
                  Default Fit Profile
                </span>
                <h3 className="font-editorial text-xl font-bold text-stone-900 mt-1">{profile.profileName}</h3>
                <p className="text-xs text-stone-500 mt-0.5">Body Shape: {profile.bodyShape} • Height: {profile.heightInches}&quot;</p>
              </div>

              <span className="bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Measurements
              </span>
            </div>

            <p className="text-xs text-stone-600 italic bg-[#FAF7F2] p-3 rounded-xl border border-[#E6DEC9]">
              &ldquo;{profile.notes}&rdquo;
            </p>

            {/* Measurement Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {profile.measurements.map((ms) => (
                <React.Fragment key={ms.id}>
                  {Object.entries(ms.values).map(([k, v]) => (
                    <div key={k} className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-[10px] text-stone-400 font-bold uppercase block">{k}</span>
                      <span className="text-base font-bold text-stone-900">{v} inches</span>
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
