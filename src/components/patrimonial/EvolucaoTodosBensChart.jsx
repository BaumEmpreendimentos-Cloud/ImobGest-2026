import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';
import { monthLabel, monthRangeBetween, valorBemNoMes, currentMonthKey } from '@/lib/patrimonial';

const CORES = [
  '#E07B39', '#1B3A5C', '#10b981', '#6366f1', '#eab308',
  '#ec4899', '#14b8a6', '#f97316', '#8b5cf6', '#0ea5e9',
  '#84cc16', '#f43f5e', '#06b6d4', '#a855f7',
];

export default function EvolucaoTodosBensChart({ bens, historicos, ocultar }) {
  // O gráfico cobre desde o mês de aquisição mais antigo até o mês corrente,
  // garantindo que bens antigos (ex.: adquiridos em 03/2024) apareçam desde a origem.
  const meses = useMemo(() => {
    const inicios = bens.map((b) => b.mes_referencia).filter(Boolean).sort();
    const inicio = inicios[0] || currentMonthKey();
    return monthRangeBetween(inicio, currentMonthKey());
  }, [bens]);

  const data = useMemo(() => {
    return meses.map((m) => {
      const ponto = { mes: monthLabel(m) };
      bens.forEach((bem) => {
        const v = valorBemNoMes(bem, historicos, m);
        ponto[bem.nome] = v == null ? null : v;
      });
      return ponto;
    });
  }, [bens, historicos, meses]);

  const fmtY = (v) => (ocultar ? '' : formatCurrency(v).replace('R$', '').trim());
  const fmtTip = (v) => (ocultar ? '••••••' : formatCurrency(v));

  if (bens.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center">
        <p className="text-sm text-slate-400">Nenhum bem para exibir no gráfico.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Evolução de Todos os Bens</h3>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="mes" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmtY} tick={{ fontSize: 10, fill: '#94a3b8' }} width={64} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(v) => (v == null ? '—' : fmtTip(v))}
            contentStyle={{ fontSize: 11, borderRadius: 8 }}
          />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          {bens.map((bem, i) => (
            <Line
              key={bem.id}
              type="monotone"
              dataKey={bem.nome}
              stroke={CORES[i % CORES.length]}
              strokeWidth={2}
              dot={{ r: 2 }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}