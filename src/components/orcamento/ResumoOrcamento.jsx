import React from 'react';
import { formatCurrency } from '@/lib/format';

export default function ResumoOrcamento({ totalPrevisto, totalPago, saldoOrcado, totalPendente, saldoProjeto }) {
  const cards = [
    { label: 'Total Previsto', value: totalPrevisto, color: 'text-[#1B3A5C]', bg: 'bg-blue-50' },
    { label: 'Total Já Pago', value: totalPago, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Saldo (Orçado)', value: saldoOrcado, color: saldoOrcado >= 0 ? 'text-blue-700' : 'text-red-700', bg: saldoOrcado >= 0 ? 'bg-blue-50' : 'bg-red-50' },
    { label: 'Lançado Não Pago', value: totalPendente, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Saldo do Projeto', value: saldoProjeto, color: saldoProjeto >= 0 ? 'text-green-700' : 'text-red-700', bg: saldoProjeto >= 0 ? 'bg-green-50' : 'bg-red-50' },
  ];
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-2">
        {cards.map((c, i) => (
          <div key={i} className={`rounded-lg border border-slate-200 p-3 ${c.bg}`}>
            <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1">{c.label}</p>
            <p className={`text-sm font-bold tabular-nums ${c.color}`}>{formatCurrency(c.value)}</p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-400 px-1">
        ℹ️ Etapas com saldo negativo (gasto superior ao previsto) são zeradas no total, pois o valor excedente já foi contabilizado no Total Já Pago — sem esse ajuste, o valor seria duplicado no projeto.
      </p>
    </div>
  );
}