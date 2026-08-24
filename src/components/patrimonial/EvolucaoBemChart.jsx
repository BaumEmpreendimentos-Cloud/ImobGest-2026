import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';
import { monthLabel } from '@/lib/patrimonial';

export default function EvolucaoBemChart({ historicos, ocultar }) {
  const data = useMemo(() => {
    return [...historicos]
      .sort((a, b) => (a.mes_referencia || '').localeCompare(b.mes_referencia || ''))
      .map((h) => ({
        mes: monthLabel(h.mes_referencia),
        valor: h.valor_liquido || 0,
      }));
  }, [historicos]);

  const fmtY = (v) => ocultar ? '' : formatCurrency(v).replace('R$', '').trim();
  const fmtTip = (v) => ocultar ? '••••••' : formatCurrency(v);

  if (data.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-6">Sem histórico para exibir.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={140}>
      <LineChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="mes" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={fmtY} tick={{ fontSize: 9, fill: '#94a3b8' }} width={56} axisLine={false} tickLine={false} />
        <Tooltip formatter={fmtTip} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
        <Line type="monotone" dataKey="valor" name="Valor Líquido" stroke="#E07B39" strokeWidth={2} dot={{ r: 2 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}