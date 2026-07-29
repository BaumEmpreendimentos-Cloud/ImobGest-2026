import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency, formatDate } from '@/lib/format';

const COLORS = {
  rendaFixa: '#1B3A5C',
  rendaVariavel: '#3B82F6',
  disponibilidade: '#E07B39',
  valoresReceber: '#8B5CF6',
  capitalTotal: '#059669',
};

export default function EvolucaoCapitalChart({ historico, valoresAReceberAtual, ocultarValores }) {
  const data = [...historico].reverse().map((c, i, arr) => {
    const disp = (c.saldo_conta || 0) + (c.saldo_renda_fixa || 0) + (c.saldo_renda_variavel || 0);
    const isLast = i === arr.length - 1;
    return {
      name: formatDate(c.data_referencia),
      rendaFixa: c.saldo_renda_fixa || 0,
      rendaVariavel: c.saldo_renda_variavel || 0,
      disponibilidade: disp,
      valoresReceber: isLast ? valoresAReceberAtual : null,
      capitalTotal: isLast ? disp + valoresAReceberAtual : null,
    };
  });

  const fmtY = (v) => ocultarValores ? '' : formatCurrency(v).replace('R$', '').trim();
  const fmtTip = (v) => ocultarValores ? '••••••' : formatCurrency(v);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Evolução do Capital</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-10">Sem dados para exibir.</p>
      ) : (
        <ResponsiveContainer width="100%" height={340}>
          <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
            <YAxis tickFormatter={fmtY} tick={{ fontSize: 10 }} stroke="#94a3b8" width={90} />
            <Tooltip formatter={fmtTip} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="rendaFixa" name="Renda Fixa" stroke={COLORS.rendaFixa} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            <Line type="monotone" dataKey="rendaVariavel" name="Renda Variável" stroke={COLORS.rendaVariavel} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            <Line type="monotone" dataKey="disponibilidade" name="Disponibilidade de Caixa" stroke={COLORS.disponibilidade} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            <Line type="monotone" dataKey="valoresReceber" name="Valores a Receber" stroke={COLORS.valoresReceber} strokeWidth={2} dot={{ r: 3 }} connectNulls />
            <Line type="monotone" dataKey="capitalTotal" name="Capital Total" stroke={COLORS.capitalTotal} strokeWidth={2} dot={{ r: 3 }} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}