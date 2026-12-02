import React, { useMemo, useState } from 'react';
import { FrameAction } from '../lib/types';
import { Info } from 'lucide-react';

interface StrengthTimelineStripProps {
  frameActions: FrameAction[];
  maxDisplayFrames?: number;
}

export const StrengthTimelineStrip: React.FC<StrengthTimelineStripProps> = ({
  frameActions,
  maxDisplayFrames = 200,
}) => {
  const [selectedFrame, setSelectedFrame] = useState<FrameAction | null>(null);
  const [bandFilter, setBandFilter] = useState<'ALL' | 'DETAIL' | 'APPROXIMATION'>('ALL');

  const displayedFrames = useMemo(() => {
    if (!frameActions || frameActions.length === 0) return [];
    const step = Math.max(1, Math.ceil(frameActions.length / maxDisplayFrames));
    return frameActions.filter((_, idx) => idx % step === 0);
  }, [frameActions, maxDisplayFrames]);

  if (!frameActions || frameActions.length === 0) {
    return (
      <div className="premium-card p-6 text-center text-slate-500 text-xs">
        No frame action telemetry available for this embedding job.
      </div>
    );
  }

  const activeFrame = selectedFrame ?? displayedFrames[0] ?? null;

  const getStrengthColor = (strength: number, band: string, dimmed: boolean) => {
    if (dimmed) return 'bg-slate-200 hover:bg-slate-300';
    if (band === 'DETAIL') {
      switch (strength) {
        case 1:
          return 'bg-teal-300 hover:bg-teal-500';
        case 2:
          return 'bg-teal-500 hover:bg-teal-600';
        case 3:
          return 'bg-emerald-500 hover:bg-emerald-600';
        case 4:
          return 'bg-emerald-700 hover:bg-emerald-800';
        default:
          return 'bg-teal-600';
      }
    } else {
      switch (strength) {
        case 1:
          return 'bg-indigo-300 hover:bg-indigo-500';
        case 2:
          return 'bg-indigo-500 hover:bg-indigo-600';
        case 3:
          return 'bg-violet-600 hover:bg-violet-700';
        case 4:
          return 'bg-violet-800 hover:bg-violet-900';
        default:
          return 'bg-indigo-600';
      }
    }
  };

  return (
    <div className="premium-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="text-sm font-semibold text-slate-900 tracking-tight">RL Policy Frame Timeline</h4>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 tabular-nums">
            {frameActions.length} frames
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          {(['ALL', 'DETAIL', 'APPROXIMATION'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setBandFilter(filter)}
              aria-pressed={bandFilter === filter}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                bandFilter === filter
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {filter === 'DETAIL' && <span className="w-2 h-2 rounded-sm bg-teal-500" aria-hidden="true" />}
              {filter === 'APPROXIMATION' && <span className="w-2 h-2 rounded-sm bg-indigo-500" aria-hidden="true" />}
              <span>{filter === 'ALL' ? 'All Bands' : filter === 'DETAIL' ? 'Detail (HF)' : 'Approx (LF)'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Frame Timeline Bar Strip */}
      <div
        className="h-20 flex items-end gap-[2px] surface-well p-2.5 overflow-x-auto"
        role="group"
        aria-label="Per-frame Q-learning action strip; height shows 1 to 4 LSBs"
      >
        {displayedFrames.map((fa) => {
          const heightPct = (fa.chosenStrength / 4) * 100;
          const dimmed = bandFilter !== 'ALL' && fa.chosenBand !== bandFilter;
          const colorClass = getStrengthColor(fa.chosenStrength, fa.chosenBand, dimmed);
          const isSelected = activeFrame?.frameIndex === fa.frameIndex;

          return (
            <button
              key={fa.frameIndex}
              type="button"
              onMouseEnter={() => setSelectedFrame(fa)}
              onFocus={() => setSelectedFrame(fa)}
              onClick={() => setSelectedFrame(fa)}
              aria-label={`Frame ${fa.frameIndex}: ${fa.chosenStrength} LSB in ${fa.chosenBand} band`}
              style={{ height: `${heightPct}%` }}
              className={`flex-1 min-w-[4px] rounded-t-sm transition-colors duration-75 ${colorClass} ${
                isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : ''
              }`}
            />
          );
        })}
      </div>

      {/* Frame Inspection Card */}
      {activeFrame ? (
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 tabular-nums">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Frame</span>
            <span className="font-mono text-slate-900 font-semibold">#{activeFrame.frameIndex}</span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Policy Action</span>
            <span
              className={`font-mono font-semibold ${
                activeFrame.chosenBand === 'DETAIL' ? 'text-teal-700' : 'text-indigo-700'
              }`}
            >
              {activeFrame.chosenStrength} LSB • {activeFrame.chosenBand === 'DETAIL' ? 'Detail' : 'Approx'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Q-Value</span>
            <span className="font-mono text-emerald-700 font-semibold">{activeFrame.qValue.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">RMS Energy</span>
            <span className="font-mono text-slate-700">{activeFrame.rmsEnergy.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">ZCR</span>
            <span className="font-mono text-slate-700">{activeFrame.zeroCrossingRate.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Flatness</span>
            <span className="font-mono text-slate-700">{activeFrame.spectralFlatness.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Centroid</span>
            <span className="font-mono text-slate-700">{activeFrame.spectralCentroid.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Entropy</span>
            <span className="font-mono text-slate-700">{activeFrame.spectralEntropy.toFixed(3)}</span>
          </div>
        </div>
      ) : (
        <div className="py-2 px-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          <span>Hover or focus any frame bar to inspect its acoustic features and Q-value.</span>
        </div>
      )}
    </div>
  );
};
