import React from 'react';
import { formatCurrency } from '@/lib/format';
import { monthLabel, valorBemNoMes, TIPO_LABELS } from '@/lib/patrimonial';

function TabelaPessoa({ bens, historicos, meses, ocultar, titulo, cor }) {
  const money = (v) => (ocultar ? '••••••' : (v == null ? '—' : formatCurrency(v || 0)));

  const totaisPorMes = meses.map((mes) => {
    const total = bens.reduce((s, b) => {
      const v = valorBemNoMes(b, historicos, mes);
      return s + (v || 0);
    }, 0);
    return total;
  });
  const totalAtual = totaisPorMes[totaisPorMes.length - 1] || 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${cor}`} />
          {titulo}
        </h3>
        <span className="text-sm font-bold text-slate-800 tabular-nums">
          {ocultar ? '••••••' : formatCurrency(totalAtual)}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
            <tr>
              <th className="text-left px-4 py-2 sticky left-0 bg-slate-50 z-10 min-w-[180px]">Bem</th>
              {meses.map((m) => (
                <th key={m} className="text-right px-3 py-2 whitespace-nowrap">{monthLabel(m)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {bens.length === 0 ? (
              <tr>
                <td colSpan={meses.length + 1} className="text-center text-slate-400 py-6">
                  Nenhum bem para esta pessoa.
                </td>
              </tr>
            ) : (
              bens.map((bem) => (
                <tr key={bem.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-2 text-slate-700 font-medium sticky left-0 bg-white z-10">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${bem.vendido ? 'bg-amber-400' : 'bg-slate-300'}`} />
                      <span className="truncate max-w-[160px]" title={bem.nome}>{bem.nome}</span>
                    </div>
                    <span className="text-[9px] text-slate-400 ml-3">{TIPO_LABELS[bem.tipo]}</span>
                  </td>
                  {meses.map((m) => {
                    const v = valorBemNoMes(bem, historicos, m);
                    return (
                      <td key={m} className="text-right px-3 py-2 tabular-nums text-slate-600 whitespace-nowrap">
                        {money(v)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
          {bens.length > 0 && (
            <tfoot>
              <tr className="bg-slate-50 font-semibold text-slate-800 border-t border-slate-200">
                <td className="px-4 py-2 sticky left-0 bg-slate-50 z-10">Total {titulo}</td>
                {totaisPorMes.map((v, i) => (
                  <td key={i} className="text-right px-3 py-2 tabular-nums whitespace-nowrap">
                    {ocultar ? '••••••' : formatCurrency(v || 0)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

export default function BensMatrixTable({ bens, historicos, meses, ocultar }) {
  const bensPF = bens.filter((b) => b.pessoa === 'fisica');
  const bensPJ = bens.filter((b) => b.pessoa === 'juridica');

  return (
    <div className="space-y-4">
      <TabelaPessoa
        bens={bensPF}
        historicos={historicos}
        meses={meses}
        ocultar={ocultar}
        titulo="Pessoa Física"
        cor="bg-[#1B3A5C]"
      />
      <TabelaPessoa
        bens={bensPJ}
        historicos={historicos}
        meses={meses}
        ocultar={ocultar}
        titulo="Pessoa Jurídica"
        cor="bg-[#E07B39]"
      />
    </div>
  );
}