import React, { useState } from 'react';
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
  const [hoveredFrame, setHoveredFrame] = useState<FrameAction | null>(null);

  if (!frameActions || frameActions.length === 0) {
    return (
      <div className="glass-card p-6 text-center text-slate-500 text-xs">
        No frame action data available for this embedding job.
      </div>
    );
  }

  // Downsample frames for display if there are too many for a single row
  const step = Math.max(1, Math.ceil(frameActions.length / maxDisplayFrames));
  const displayedFrames = frameActions.filter((_, idx) => idx % step === 0);

  const getStrengthColor = (strength: number, band: string) => {
    // Detail band is cyan-emerald, Approximation band is violet/blue
    if (band === 'DETAIL') {
      switch (strength) {
        case 1: return 'bg-cyan-500/40 hover:bg-cyan-400';
        case 2: return 'bg-cyan-500/70 hover:bg-cyan-400';
        case 3: return 'bg-emerald-500/80 hover:bg-emerald-400';
        case 4: return 'bg-emerald-400 hover:bg-emerald-300';
        default: return 'bg-cyan-500';
      }
    } else {
      switch (strength) {
        case 1: return 'bg-indigo-500/40 hover:bg-indigo-400';
        case 2: return 'bg-indigo-500/70 hover:bg-indigo-400';
        case 3: return 'bg-violet-500/80 hover:bg-violet-400';
        case 4: return 'bg-violet-400 hover:bg-violet-300';
        default: return 'bg-indigo-500';
      }
    }
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-white tracking-tight">RL Policy Frame Timeline Strip</h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">
            {frameActions.length} Total Frames
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/70" />
            <span>Detail Band</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/70" />
            <span>Approx Band</span>
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <span>Height = LSB Strength (1–4)</span>
          </div>
        </div>
      </div>

      {/* Frame Timeline Bar Grid */}
      <div className="h-16 flex items-end gap-[1px] bg-dark-900/90 p-2 rounded-lg border border-slate-800/80 overflow-x-auto">
        {displayedFrames.map((fa) => {
          const heightPct = (fa.chosenStrength / 4) * 100;
          const colorClass = getStrengthColor(fa.chosenStrength, fa.chosenBand);

          return (
            <div
              key={fa.frameIndex}
              onMouseEnter={() => setHoveredFrame(fa)}
              onMouseLeave={() => setHoveredFrame(null)}
              style={{ height: `${heightPct}%` }}
              className={`flex-1 min-w-[3px] rounded-t-[1px] transition-all duration-75 cursor-pointer ${colorClass}`}
            />
          );
        })}
      </div>

      {/* Frame Inspection Card */}
      {hoveredFrame ? (
        <div className="mt-3 p-3 rounded-lg bg-dark-900 border border-cyan-500/30 text-xs grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Frame</span>
            <span className="font-mono text-white font-semibold">#{hoveredFrame.frameIndex}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Action</span>
            <span className="font-mono text-cyan-400 font-semibold">
              {hoveredFrame.chosenStrength} LSB • {hoveredFrame.chosenBand === 'DETAIL' ? 'Detail (HF)' : 'Approx (LF)'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Q-Value</span>
            <span className="font-mono text-emerald-400 font-semibold">{hoveredFrame.qValue.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">RMS Energy</span>
            <span className="font-mono text-slate-300">{hoveredFrame.rmsEnergy.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">ZCR</span>
            <span className="font-mono text-slate-300">{hoveredFrame.zeroCrossingRate.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Flatness</span>
            <span className="font-mono text-slate-300">{hoveredFrame.spectralFlatness.toFixed(3)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Centroid</span>
            <span className="font-mono text-slate-300">{hoveredFrame.spectralCentroid.toFixed(3)}</span>
          </div>
        </div>
      ) : (
        <div className="mt-3 py-2 px-3 rounded-lg bg-dark-900/40 border border-slate-800/40 text-[11px] text-slate-500 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>Hover over any frame in the strip to inspect the Q-learning agent's local feature vector and Q-value.</span>
        </div>
      )}
    </div>
  );
};
