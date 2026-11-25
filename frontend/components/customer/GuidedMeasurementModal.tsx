'use client';

import React, { useState } from 'react';
import { 
  X, Check, AlertTriangle, QrCode, Play, HelpCircle, ChevronRight, ChevronLeft, ShieldCheck 
} from 'lucide-react';
import { store } from '@/lib/store';
import { DesignSpec, MeasurementRecord } from '@/lib/types';

interface GuidedMeasurementModalProps {
  designSpec?: DesignSpec | null;
  onClose: () => void;
  onComplete: (measurementRecord: MeasurementRecord) => void;
}

export const GuidedMeasurementModal: React.FC<GuidedMeasurementModalProps> = ({
  designSpec,
  onClose,
  onComplete
}) => {
  const [garmentType, setGarmentType] = useState<string>(designSpec?.garmentType || 'Blouse');
  const [measurementMode, setMeasurementMode] = useState<'guided' | 'use_saved' | 'strip_qr'>('guided');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Section 18: Indian Tailoring Specific Measurement Steps
  const measurementSteps: Record<string, Array<{ key: string; label: string; defaultVal: number; instructions: string; videoUrl: string }>> = {
    Blouse: [
      { key: 'bust', label: '1. Bust Circumference', defaultVal: 34.5, instructions: 'Stand straight. Place strip around fullest part of bust. Keep snug, not tight.', videoUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80' },
      { key: 'waist', label: '2. Lower Waist (Hem Level)', defaultVal: 28.0, instructions: 'Measure exactly where the bottom hem of your blouse will sit.', videoUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80' },
      { key: 'shoulder', label: '3. Shoulder Tip-to-Tip', defaultVal: 14.5, instructions: 'From left shoulder seam across back bone to right shoulder tip.', videoUrl: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=400&q=80' },
      { key: 'armhole', label: '4. Armhole Circumference', defaultVal: 15.0, instructions: 'Pass strip under armpit around top of shoulder joint.', videoUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80' },
      { key: 'sleeveLength', label: '5. Sleeve Length', defaultVal: 10.0, instructions: 'From shoulder bone down to elbow or desired sleeve hem.', videoUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80' },
      { key: 'neckDepthFront', label: '6. Front Cleavage Dip', defaultVal: 7.5, instructions: 'Diagonally from shoulder join to desired front neckline depth.', videoUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80' }
    ],
    Kurti: [
      { key: 'bust', label: '1. Chest / Bust', defaultVal: 36.0, instructions: 'Around fullest part of chest for comfortable tunic drape.', videoUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80' },
      { key: 'waist', label: '2. Natural Waist', defaultVal: 30.0, instructions: 'At belly button level for proper side slit placement.', videoUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80' },
      { key: 'hips', label: '3. Full Hips', defaultVal: 40.0, instructions: 'Around fullest part of hips for easy movement.', videoUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80' },
      { key: 'garmentLength', label: '4. Kurti Full Length', defaultVal: 42.0, instructions: 'From shoulder join straight down to knee level.', videoUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80' }
    ]
  };

  const steps = measurementSteps[garmentType] || measurementSteps.Blouse;
  const currentStep = steps[currentStepIndex];

  const [measuredValues, setMeasuredValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    steps.forEach(s => { init[s.key] = s.defaultVal; });
    return init;
  });

  const [consistencyWarning, setConsistencyWarning] = useState<string | null>(null);
  const [isQrScanned, setIsQrScanned] = useState(false);

  const handleConfirmValue = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) {
      setConsistencyWarning('Enter a measurement greater than zero before continuing.');
      return;
    }

    const savedProfiles = store.getFitProfiles();
    if (savedProfiles.length > 0 && savedProfiles[0].measurements.length > 0) {
      const prevVals = savedProfiles[0].measurements[0].values;
      const check = store.validateMeasurementConsistency({ [currentStep.key]: val }, prevVals);
      if (!check.valid && check.warning) {
        setConsistencyWarning(check.warning);
        return;
      }
    }

    setConsistencyWarning(null);
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      finishRecord();
    }
  };

  const finishRecord = (
    values: MeasurementRecord['values'] = measuredValues,
    measuredBy: MeasurementRecord['measuredBy'] = measurementMode === 'strip_qr' ? 'strip_qr' : 'self',
    verified = false
  ) => {
    const record: MeasurementRecord = {
      id: `ms_${Date.now()}`,
      userId: store.getCurrentUser().id,
      garmentType,
      values,
      unit: 'inches',
      measuredBy,
      verified,
      updatedAt: new Date().toLocaleDateString()
    };
    onComplete(record);
  };

  const handleUseSavedProfile = () => {
    const profile = store.getFitProfiles().find(item =>
      item.userId === store.getCurrentUser().id &&
      item.measurements.some(measurement => measurement.garmentType === garmentType)
    );
    const savedMeasurement = profile?.measurements.find(measurement => measurement.garmentType === garmentType);
    if (!savedMeasurement) {
      setConsistencyWarning(`No saved ${garmentType} measurements found. Use guided measurements or save a matching profile first.`);
      return;
    }

    setMeasurementMode('use_saved');
    finishRecord(savedMeasurement.values, 'garment', savedMeasurement.verified);
  };

  const handleSimulateQrScan = () => {
    setIsQrScanned(true);
    const autoValues = {
      bust: 34.5,
      waist: 28.0,
      shoulder: 14.5,
      armhole: 15.0,
      sleeveLength: 10.0,
      neckDepthFront: 7.5
    };
    setMeasuredValues(autoValues);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-[#FAF7F2] w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-[#E6DEC9] relative p-6 space-y-5">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="border-b border-[#E6DEC9] pb-3">
          <span className="text-[10px] font-mono uppercase text-[#A93226] font-bold tracking-wider">
            TEJSTITCH GUIDED MEASUREMENTS
          </span>
          <h2 className="font-editorial text-2xl font-bold text-stone-900">
            Let&apos;s Get Your {garmentType} Fit Right
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">Takes about 3 minutes. Garment-specific tailor guidance.</p>
        </div>

        {/* Mode Selector */}
        <div className="flex gap-2 text-xs font-bold">
          <button
            onClick={() => setMeasurementMode('guided')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              measurementMode === 'guided' ? 'bg-[#1A1817] text-white' : 'bg-white border border-[#E6DEC9] text-stone-700'
            }`}
          >
            Guided 3-Min Fit
          </button>
          <button
            onClick={() => setMeasurementMode('strip_qr')}
            className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              measurementMode === 'strip_qr' ? 'bg-[#1A1817] text-amber-300' : 'bg-white border border-[#E6DEC9] text-stone-700'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            Scan Measure Strip QR
          </button>
          <button
            onClick={handleUseSavedProfile}
            className="flex-1 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 transition-colors"
          >
            Use Saved Fit Profile
          </button>
        </div>

        {/* GUIDED WORKFLOW BODY */}
        {measurementMode === 'guided' && (
          <div className="space-y-4">
            {/* SECTION 17: Visual Progress Indicator Dots */}
            <div className="flex justify-between items-center text-xs font-bold text-stone-600">
              <span className="text-[#A93226] flex items-center gap-1.5">
                <span className="font-mono">
                  {steps.map((_, i) => (i <= currentStepIndex ? '● ' : '○ '))}
                </span>
                <span>STEP {currentStepIndex + 1} OF {steps.length}</span>
              </span>
              <span>{Math.round(((currentStepIndex + 1) / steps.length) * 100)}% Completed</span>
            </div>

            <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-[#A93226] h-full transition-all duration-300"
                style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
              />
            </div>

            {/* Step Content */}
            <div className="bg-white p-5 rounded-2xl border border-[#E6DEC9] space-y-4 shadow-sm">
              <div className="flex gap-4 items-start">
                <div className="w-28 h-28 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                  <img src={currentStep.videoUrl} alt={currentStep.label} className="w-full h-full object-cover" />
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="font-editorial text-lg font-bold text-stone-900">{currentStep.label}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">{currentStep.instructions}</p>
                </div>
              </div>

              {/* Consistency Warning Alert */}
              {consistencyWarning && (
                <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{consistencyWarning}</span>
                </div>
              )}

              {/* Measurement Input */}
              <div className="p-4 bg-[#FAF7F2] rounded-xl border border-[#E6DEC9] flex items-center justify-between">
                <label htmlFor="guided-measurement-value" className="text-xs font-bold text-stone-800">MEASUREMENT (INCHES):</label>
                <input 
                id="guided-measurement-value"
                type="number" 
                step="0.5"
                min="0.5"
                  value={measuredValues[currentStep.key] || ''}
                  onChange={(e) => setMeasuredValues({ ...measuredValues, [currentStep.key]: parseFloat(e.target.value) || 0 })}
                  className="w-28 bg-white border-2 border-[#C5A880] text-stone-900 font-bold text-base rounded-xl px-3 py-1.5 text-center focus:outline-none focus:ring-2 focus:ring-[#A93226]"
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-between items-center pt-2">
                <button
                  disabled={currentStepIndex === 0}
                  onClick={() => setCurrentStepIndex(currentStepIndex - 1)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4 inline" /> Previous
                </button>

                <button
                  onClick={() => handleConfirmValue(measuredValues[currentStep.key])}
                  className="px-6 py-2.5 bg-[#A93226] hover:bg-[#8E281F] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  CONFIRM & CONTINUE <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STRIP QR SCANNER MODE */}
        {measurementMode === 'strip_qr' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E6DEC9] text-center space-y-4 shadow-sm">
            <QrCode className="w-16 h-16 text-[#A93226] mx-auto animate-pulse" />
            <h3 className="font-editorial text-xl font-bold text-stone-900">Measure Strip QR · Demo</h3>
            <p className="text-xs text-stone-600 max-w-md mx-auto">
              Camera scanning is not connected in this prototype. Simulate a scan to preview sample measurements.
            </p>

            {isQrScanned ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl space-y-2">
                <Check className="w-6 h-6 text-emerald-600 mx-auto" />
                <span className="font-bold">QR Scanned & Measurements Auto-Synced!</span>
                <p className="text-[11px]">Bust: 34.5&quot; | Waist: 28.0&quot; | Shoulder: 14.5&quot; | Armhole: 15.0&quot;</p>
                <button
                  onClick={() => finishRecord()}
                  className="w-full py-2.5 bg-emerald-800 text-white font-bold rounded-xl text-xs shadow"
                >
                  CONFIRM & USE MEASUREMENTS
                </button>
              </div>
            ) : (
              <button
                onClick={handleSimulateQrScan}
                className="px-6 py-3 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-xl shadow-lg hover:bg-stone-800"
              >
                SIMULATE QR STRIP CAMERA SCAN
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
