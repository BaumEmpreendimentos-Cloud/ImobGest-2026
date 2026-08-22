import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Package } from 'lucide-react';
import { formatCurrency, titleCase } from '@/lib/format';

export default function CascataCustos({ data, total, emptyMessage = 'Nenhum dado encontrado.' }) {
  const [openCats, setOpenCats] = useState({});
  const [openEtapas, setOpenEtapas] = useState({});
  const [openInsumos, setOpenInsumos] = useState({});

  const toggleCat = (key) => setOpenCats(s => ({ ...s, [key]: !s[key] }));
  const toggleEtapa = (catKey, etKey) => setOpenEtapas(s => ({ ...s, [`${catKey}::${etKey}`]: !s[`${catKey}::${etKey}`] }));
  const toggleInsumo = (catKey, etKey, insKey) => setOpenInsumos(s => ({ ...s, [`${catKey}::${etKey}::${insKey}`]: !s[`${catKey}::${etKey}::${insKey}`] }));

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 mb-6 p-6">
        <div className="flex items-center gap-2 mb-3">
          <Package className="w-4 h-4 text-[#D97706]" />
          <h2 className="text-sm font-semibold text-slate-700">Detalhamento de Custos</h2>
        </div>
        <p className="text-sm text-slate-400 text-center py-6">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 mb-6 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
        <Package className="w-4 h-4 text-[#D97706]" />
        <h2 className="text-sm font-semibold text-slate-700">Detalhamento de Custos</h2>
      </div>

      <div className="flex items-center px-4 py-2 bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wide">
        <span className="flex-1">Categoria / Etapa / Insumo</span>
        <span className="w-28 text-right">Valor</span>
        <span className="w-16 text-right">% Total</span>
      </div>

      {data.map((cat) => {
        const catOpen = !!openCats[cat.key];
        return (
          <div key={cat.key} className="border-t border-slate-100">
            <button
              onClick={() => toggleCat(cat.key)}
              className="w-full flex items-center px-4 py-2.5 hover:bg-slate-50 text-left no-select"
            >
              <span className="flex-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 min-w-0">
                {catOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />}
                <span className="truncate">{titleCase(cat.label)}</span>
              </span>
              <span className="w-28 text-right text-sm font-medium text-red-600 tabular-nums">{formatCurrency(cat.valor)}</span>
              <span className="w-16 text-right text-xs text-slate-400 tabular-nums">{total > 0 ? ((cat.valor / total) * 100).toFixed(1) : '0'}%</span>
            </button>

            {catOpen && cat.etapas.map((et) => {
              const etKey = `${cat.key}::${et.key}`;
              const etOpen = !!openEtapas[etKey];
              return (
                <div key={et.key} className="bg-slate-50/40">
                  <button
                    onClick={() => toggleEtapa(cat.key, et.key)}
                    className="w-full flex items-center pl-8 pr-4 py-2 hover:bg-slate-50 text-left no-select border-t border-slate-50"
                  >
                    <span className="flex-1 flex items-center gap-1.5 text-sm font-medium text-slate-600 min-w-0">
                      {etOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />}
                      <span className="truncate">{titleCase(et.label)}</span>
                    </span>
                    <span className="w-28 text-right text-sm text-red-600 tabular-nums">{formatCurrency(et.valor)}</span>
                    <span className="w-16 text-right text-xs text-slate-400 tabular-nums">{total > 0 ? ((et.valor / total) * 100).toFixed(1) : '0'}%</span>
                  </button>

                  {etOpen && et.insumos.map((ins) => {
                    const insKey = `${cat.key}::${et.key}::${ins.key}`;
                    const insOpen = !!openInsumos[insKey];
                    return (
                      <div key={ins.key} className="bg-slate-50/20">
                        <button
                          onClick={() => toggleInsumo(cat.key, et.key, ins.key)}
                          className="w-full flex items-center pl-12 pr-4 py-2 hover:bg-slate-50 text-left no-select border-t border-slate-50"
                        >
                          <span className="flex-1 flex items-center gap-1.5 text-sm text-slate-600 min-w-0">
                            {insOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />}
                            <span className="truncate">{titleCase(ins.label)}</span>
                          </span>
                          <span className="w-28 text-right text-sm text-red-600 tabular-nums">{formatCurrency(ins.valor)}</span>
                          <span className="w-16 text-right text-xs text-slate-400 tabular-nums">{total > 0 ? ((ins.valor / total) * 100).toFixed(1) : '0'}%</span>
                        </button>

                        {insOpen && (
                          <div className="bg-white pl-16 pr-4 pb-3 pt-1 border-t border-slate-50">
                            {ins.itens.length > 0 ? (
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                  <thead>
                                    <tr className="text-slate-400 uppercase text-[10px]">
                                      <th className="text-left py-1.5 font-medium">Fornecedor</th>
                                      <th className="text-left py-1.5 font-medium">Material</th>
                                      <th className="text-right py-1.5 font-medium">Qtd.</th>
                                      <th className="text-right py-1.5 font-medium">Preço Unit.</th>
                                      <th className="text-right py-1.5 font-medium">Valor</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {ins.itens.map((item, idx) => (
                                      <tr key={idx}>
                                        <td className="py-1.5 text-slate-600">{item.fornecedor || '—'}</td>
                                        <td className="py-1.5 text-slate-600">{item.material || '—'}</td>
                                        <td className="py-1.5 text-right text-slate-600 tabular-nums">{item.quantidade != null ? item.quantidade : '—'}</td>
                                        <td className="py-1.5 text-right text-slate-600 tabular-nums">{item.valorUnitario != null ? formatCurrency(item.valorUnitario) : '—'}</td>
                                        <td className="py-1.5 text-right tabular-nums">
                                          {item.pago ? (
                                            <span className="text-red-600 font-medium">{formatCurrency(item.valor)}</span>
                                          ) : (
                                            <span className="text-slate-400">{formatCurrency(item.valor)} <span className="text-[10px]">(pend.)</span></span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 py-2">Nenhum item encontrado.</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
      })}

      <div className="flex items-center px-4 py-2.5 bg-slate-50 font-medium border-t">
        <span className="flex-1 text-sm text-slate-700">Total da obra</span>
        <span className="w-28 text-right text-sm text-[#1B3A5C] tabular-nums">{formatCurrency(total)}</span>
        <span className="w-16 text-right text-xs text-slate-400">100%</span>
      </div>
    </div>
  );
}