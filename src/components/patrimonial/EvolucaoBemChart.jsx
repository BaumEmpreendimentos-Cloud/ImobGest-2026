import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';
import { monthLabel, monthRangeBetween, valorBemNoMes, currentMonthKey } from '@/lib/patrimonial';

export default function EvolucaoBemChart({ bem, historicos, ocultar }) {
  const data = useMemo(() => {
    if (!bem) return [];
    const inicio = bem.mes_referencia || currentMonthKey();
    const fim = (bem.vendido && bem.mes_venda) ? bem.mes_venda : currentMonthKey();
    const meses = monthRangeBetween(inicio, fim);
    return meses.map((m) => ({
      mes: monthLabel(m),
      valor: valorBemNoMes(bem, historicos, m),
    }));
  }, [bem, historicos]);

  const fmtY = (v) => (ocultar ? '' : formatCurrency(v).replace('R$', '').trim());
  const fmtTip = (v) => (ocultar ? '••••••' : formatCurrency(v));

  if (data.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-6">Sem histórico para exibir.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={140}>
      <LineChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="mes" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={fmtY} tick={{ fontSize: 9, fill: '#94a3b8' }} width={56} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => (v == null ? '—' : fmtTip(v))} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
        <Line type="monotone" dataKey="valor" name="Valor Líquido" stroke="#E07B39" strokeWidth={2} dot={{ r: 2 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}