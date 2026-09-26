import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  badge?: string;
  badgeColor?: 'cyan' | 'emerald' | 'amber' | 'slate';
  icon: LucideIcon;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  subtext,
  badge,
  badgeColor = 'cyan',
  icon: Icon,
}) => {
  const badgeClasses = {
    cyan: 'bg-cyan-950/80 text-cyan-400 border-cyan-800/50',
    emerald: 'bg-emerald-950/80 text-emerald-400 border-emerald-800/50',
    amber: 'bg-amber-950/80 text-amber-400 border-amber-800/50',
    slate: 'bg-slate-800 text-slate-300 border-slate-700',
  }[badgeColor];

  return (
    <div className="glass-card p-5 relative overflow-hidden group hover:border-slate-700 transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-display text-white tracking-tight">
              {typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(2) : value}
            </span>
            {unit && <span className="text-xs font-mono text-slate-400">{unit}</span>}
          </div>
          {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="w-9 h-9 rounded-lg bg-dark-900 border border-slate-800 flex items-center justify-center text-cyan-400 group-hover:border-cyan-500/30 group-hover:text-cyan-300 transition-colors">
            <Icon className="w-5 h-5" />
          </div>
          {badge && (
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badgeClasses}`}>
              {badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
