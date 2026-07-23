import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

export default function InsumosAccordion({
  title,
  icon: Icon,
  iconColor = '#E07B39',
  groups,
  total,
  totalLabel = 'Total',
  emptyMessage = 'Nenhum dado encontrado.',
  headerExtra = null,
}) {
  const [openKey, setOpenKey] = useState(null);
  const [loadingKey, setLoadingKey] = useState(null);
  const [cache, setCache] = useState({});

  const toggle = async (g) => {
    if (openKey === g.key) {
      setOpenKey(null);
      return;
    }
    setOpenKey(g.key);
    if (!cache[g.key]) {
      setLoadingKey(g.key);
      try {
        const rows = await Promise.resolve(g.getOperacoes());
        setCache((s) => ({ ...s, [g.key]: rows }));
      } finally {
        setLoadingKey(null);
      }
    }
  };

  return (
    <div className="border-t border-slate-100 pt-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4" style={{ color: iconColor }} />}
          <h4 className="font-semibold text-slate-700 text-sm">{title}</h4>
        </div>
        {headerExtra}
      </div>

      {groups.length > 0 ? (
        <div className="rounded-lg border border-slate-100 overflow-hidden">
          <div className="flex items-center px-4 py-2 bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wide">
            <span className="flex-1">Detalhamento</span>
            <span className="w-28 text-right">Valor</span>
            <span className="w-16 text-right">% Total</span>
          </div>

          {groups.map((g) => {
            const isOpen = openKey === g.key;
            const rows = cache[g.key] || [];
            return (
              <div key={g.key} className="border-t border-slate-50">
                <button
                  onClick={() => toggle(g)}
                  className="w-full flex items-center px-4 py-2.5 hover:bg-slate-50 text-left no-select"
                >
                  <span className="flex-1 flex items-center gap-1.5 text-sm font-medium text-slate-700 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    )}
                    <span className="truncate">{g.label}</span>
                  </span>
                  <span className="w-28 text-right text-sm text-red-600 tabular-nums">{formatCurrency(g.valor)}</span>
                  <span className="w-16 text-right text-xs text-slate-400 tabular-nums">
                    {total > 0 ? ((g.valor / total) * 100).toFixed(1) : '0'}%
                  </span>
                </button>

                {isOpen && (
                  <div className="bg-slate-50/60 px-4 pb-3 pt-1">
                    {loadingKey === g.key ? (
                      <div className="flex items-center gap-2 py-3 text-slate-400 text-xs">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando operações...
                      </div>
                    ) : rows.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-slate-400 uppercase text-[10px]">
                               <th className="text-left py-1.5 font-medium">Insumo</th>
                               <th className="text-left py-1.5 font-medium">Fornecedor</th>
                               <th className="text-right py-1.5 font-medium">Qtd.</th>
                               <th className="text-right py-1.5 font-medium">Preço Unit.</th>
                               <th className="text-right py-1.5 font-medium">Valor Pago</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rows.map((op, idx) => (
                              <tr key={idx}>
                                <td className="py-1.5 text-slate-600">{op.insumo || '—'}</td>
                                <td className="py-1.5 text-slate-600">{op.fornecedor || '—'}</td>
                                <td className="py-1.5 text-right text-slate-600 tabular-nums">
                                   {op.quantidade != null ? op.quantidade : '—'}
                                 </td>
                                <td className="py-1.5 text-right text-slate-600 tabular-nums">
                                  {op.valorUnitario != null ? formatCurrency(op.valorUnitario) : '—'}
                                </td>
                                 <td className="py-1.5 text-right tabular-nums">
                                  {op.pago ? (
                                    <span className="text-red-600 font-medium">{formatCurrency(op.valor)}</span>
                                  ) : (
                                    <span className="text-slate-400">
                                      {formatCurrency(op.valor)} <span className="text-[10px]">(pend.)</span>
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 py-2">Nenhuma operação encontrada.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex items-center px-4 py-2.5 bg-slate-50 font-medium border-t">
            <span className="flex-1 text-sm text-slate-700">{totalLabel}</span>
            <span className="w-28 text-right text-sm text-[#1B3A5C] tabular-nums">{formatCurrency(total)}</span>
            <span className="w-16 text-right text-xs text-slate-400">100%</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-400 text-center py-6">{emptyMessage}</p>
      )}
    </div>
  );
}