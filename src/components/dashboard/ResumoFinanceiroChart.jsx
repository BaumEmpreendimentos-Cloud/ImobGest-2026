import React, { useMemo } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { formatCurrency } from '@/lib/format';
import { monthLabel, toMonthKey, buildMonthRange } from '@/lib/fluxoCaixa';

export default function ResumoFinanceiroChart({ lancamentos, mesSelecionado, empreendimentoId, hidden }) {
  const data = useMemo(() => {
    const [y, m] = mesSelecionado.split('-').map(Number);
    const end = new Date(y, m - 1, 1);
    const start = new Date(y, m - 7, 1); // 6 meses atrás
    const startKey = toMonthKey(start);
    const endKey = toMonthKey(end);
    const meses = buildMonthRange(startKey, endKey);

    const filtrados = (lancamentos || []).filter(
      (l) => l.status === 'pago' && l.data_pagamento &&
        (!empreendimentoId || l.empreendimento_id === empreendimentoId)
    );

    let accCusto = 0;
    let accReceita = 0;
    return meses.map((key) => {
      const [my, mm] = key.split('-').map(Number);
      const mesLanc = filtrados.filter((l) => {
        const d = new Date(l.data_pagamento.length === 10 ? l.data_pagamento + 'T00:00:00' : l.data_pagamento);
        return d.getMonth() + 1 === mm && d.getFullYear() === my;
      });
      const custoMes = mesLanc.filter((l) => l.tipo === 'despesa').reduce((s, l) => s + (l.valor || 0), 0);
      const receitaMes = mesLanc.filter((l) => l.tipo === 'receita').reduce((s, l) => s + (l.valor || 0), 0);
      accCusto += custoMes;
      accReceita += receitaMes;
      return { mes: monthLabel(key), Custo: accCusto, Receita: accReceita };
    });
  }, [lancamentos, mesSelecionado, empreendimentoId]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-slate-700">Resumo financeiro (acumulado)</h2>
          <p className="text-xs text-slate-400 mt-0.5">Últimos 6 meses até o período selecionado</p>
        </div>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              width={70}
              tickFormatter={(v) => hidden ? '•••' : (() => {
                if (v >= 1000000) return `R$ ${(v / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}M`;
                if (v >= 1000) return `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k`;
                return `R$ ${v}`;
              })()}
            />
            {!hidden && (
            <Tooltip
              formatter={(v) => formatCurrency(v)}
              contentStyle={{ borderRadius: '0.5rem', border: '1px solid #e2e8f0', fontSize: '12px' }}
            />
            )}
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="line" />
            <Line type="monotone" dataKey="Custo" name="Custo real" stroke="#E07B39" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="Receita" name="Receita faturada" stroke="#1B3A5C" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}