import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function KpiCard({ label, value, sub, icon: Icon, iconColor, iconBg, trend, loading, hidden }) {
  const hasTrend = trend != null && !isNaN(trend);
  const up = hasTrend && trend >= 0;
  const displayValue = hidden ? '•••••' : value;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', iconBg)}>
          {Icon && <Icon className={cn('w-5 h-5', iconColor)} />}
        </div>
        {hasTrend && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full',
              up ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
            )}
          >
            {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(trend).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-800 truncate">
        {loading ? <span className="inline-block w-20 h-6 bg-slate-100 rounded animate-pulse" /> : displayValue}
      </p>
      <p className="text-sm text-slate-600 mt-0.5 font-medium">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}