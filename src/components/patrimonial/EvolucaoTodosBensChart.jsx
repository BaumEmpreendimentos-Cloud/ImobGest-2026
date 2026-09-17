import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';
import { monthLabel, valorBemNoMes } from '@/lib/patrimonial';

const LINHAS = [
  { key: 'imovel_pf', label: 'Imóveis PF', tipo: 'imovel', pessoa: 'fisica', color: '#1B3A5C' },
  { key: 'imovel_pj', label: 'Imóveis PJ', tipo: 'imovel', pessoa: 'juridica', color: '#E07B39' },
  { key: 'liquidez_pf', label: 'Liquidez PF', tipo: 'liquidez', pessoa: 'fisica', color: '#10b981' },
  { key: 'liquidez_pj', label: 'Liquidez PJ', tipo: 'liquidez', pessoa: 'juridica', color: '#6366f1' },
];

export default function EvolucaoTodosBensChart({ bens, historicos, meses, ocultar }) {

  const data = useMemo(() => {
    return meses.map((m) => {
      const ponto = { mes: monthLabel(m) };
      LINHAS.forEach((linha) => {
        const total = bens
          .filter((b) => b.tipo === linha.tipo && b.pessoa === linha.pessoa)
          .reduce((s, b) => {
            const v = valorBemNoMes(b, historicos, m);
            return s + (v == null ? 0 : v);
          }, 0);
        ponto[linha.key] = total;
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
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Evolução Patrimonial</h3>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="mes" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmtY} tick={{ fontSize: 10, fill: '#94a3b8' }} width={64} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(v) => (v == null ? '—' : fmtTip(v))}
            contentStyle={{ fontSize: 11, borderRadius: 8 }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {LINHAS.map((linha) => (
            <Line
              key={linha.key}
              type="monotone"
              dataKey={linha.key}
              name={linha.label}
              stroke={linha.color}
              strokeWidth={2}
              dot={{ r: 2 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}