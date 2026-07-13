import React from 'react';
import { formatCurrency } from '@/lib/format';

export default function MetricCard({ label, value, percentage, valueColor = 'text-slate-800' }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${valueColor}`}>{formatCurrency(value)}</p>
      {percentage !== undefined && <p className="text-xs text-slate-400 mt-1">{percentage} do VGV</p>}
    </div>
  );
}