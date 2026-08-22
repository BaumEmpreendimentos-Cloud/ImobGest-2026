import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatCurrency, titleCase } from '@/lib/format';

const COLORS = ['#1B3A5C', '#E07B39', '#2E7D32', '#D97706', '#7C3AED', '#DC2626', '#0891B2', '#BE185D', '#65A30D', '#C2410C'];

export default function EtapasPieChart({ data, total }) {
  if (!data || data.length === 0) return null;

  const chartData = data.map(d => ({ name: titleCase(d.label), value: d.valor }));
  const top = chartData.slice(0, 8);
  const outros = chartData.slice(8).reduce((s, d) => s + d.value, 0);
  const finalData = outros > 0 ? [...top, { name: 'Outros', value: outros }] : top;

  return (
    <div className="bg-white rounded-xl border border-slate-200 mb-6 p-5">
      <h2 className="text-sm font-semibold text-slate-700 mb-4">Custos por Etapa — Proporção do Total</h2>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={finalData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={100}
            label={({ percent }) => `${(percent * 100).toFixed(1)}%`}
            labelLine={false}
            style={{ fontSize: 11 }}
          >
            {finalData.map((_, idx) => (
              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}