import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  badge?: string;
  badgeColor?: 'teal' | 'emerald' | 'amber' | 'indigo' | 'slate';
  icon: LucideIcon;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  subtext,
  badge,
  badgeColor = 'teal',
  icon: Icon,
}) => {
  const badgeClasses = {
    teal: 'bg-teal-50 text-teal-800 border-teal-200',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  }[badgeColor];

  return (
    <div className="premium-card premium-card-hover p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">{label}</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-display text-slate-900 tracking-tight tabular-nums">
              {typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(2) : value}
            </span>
            {unit && <span className="text-xs font-mono font-medium text-slate-500">{unit}</span>}
          </div>
          {subtext && <p className="mt-1 text-xs text-slate-500 truncate">{subtext}</p>}
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-center text-teal-700">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
          {badge && (
            <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${badgeClasses}`}>
              {badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
