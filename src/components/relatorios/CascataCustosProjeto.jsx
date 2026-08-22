import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Package } from 'lucide-react';
import { formatCurrency, titleCase } from '@/lib/format';

export default function CascataCustosProjeto({ data, total, onInsumoClick, emptyMessage = 'Nenhum dado encontrado.' }) {
  const [openCats, setOpenCats] = useState({});
  const [openEtapas, setOpenEtapas] = useState({});

  const toggleCat = (key) => setOpenCats(s => ({ ...s, [key]: !s[key] }));
  const toggleEtapa = (catKey, etKey) => setOpenEtapas(s => ({ ...s, [`${catKey}::${etKey}`]: !s[`${catKey}::${etKey}`] }));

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

  const pct = (v, base) => base > 0 ? ((v / base) * 100).toFixed(1) : '0';

  return (
    <div className="bg-white rounded-xl border border-slate-200 mb-6 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
        <Package className="w-4 h-4 text-[#D97706]" />
        <h2 className="text-sm font-semibold text-slate-700">Detalhamento de Custos</h2>
      </div>

      <div className="flex items-center px-4 py-2 bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wide">
        <span className="flex-1">Categoria / Etapa / Insumo</span>
        <span className="w-24 text-right">Qtd.</span>
        <span className="w-32 text-right">Valor</span>
        <span className="w-20 text-right">% Relativo</span>
        <span className="w-20 text-right">% Total</span>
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
              <span className="w-24 text-right text-xs text-slate-300">—</span>
              <span className="w-32 text-right text-sm font-medium text-red-600 tabular-nums">{formatCurrency(cat.valor)}</span>
              <span className="w-20 text-right text-xs text-slate-300">—</span>
              <span className="w-20 text-right text-xs text-slate-400 tabular-nums">{pct(cat.valor, total)}%</span>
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
                    <span className="w-24 text-right text-xs text-slate-300">—</span>
                    <span className="w-32 text-right text-sm text-red-600 tabular-nums">{formatCurrency(et.valor)}</span>
                    <span className="w-20 text-right text-xs text-slate-500 tabular-nums">{pct(et.valor, cat.valor)}%</span>
                    <span className="w-20 text-right text-xs text-slate-400 tabular-nums">{pct(et.valor, total)}%</span>
                  </button>

                  {etOpen && et.insumos.map((ins) => (
                    <div key={ins.key} className="bg-slate-50/20">
                      <button
                        onClick={() => onInsumoClick && onInsumoClick(ins)}
                        className="w-full flex items-center pl-12 pr-4 py-2 hover:bg-blue-50 text-left no-select border-t border-slate-50 transition-colors"
                      >
                        <span className="flex-1 flex items-center gap-1.5 text-sm text-slate-600 min-w-0">
                          <span className="w-3.5 flex-shrink-0" />
                          <span className="truncate text-[#1B3A5C] hover:underline">{titleCase(ins.label)}</span>
                        </span>
                        <span className="w-24 text-right text-sm text-slate-600 tabular-nums">{ins.quantidade ? ins.quantidade.toLocaleString('pt-BR') : '—'}</span>
                        <span className="w-32 text-right text-sm text-red-600 tabular-nums">{formatCurrency(ins.valor)}</span>
                        <span className="w-20 text-right text-xs text-slate-500 tabular-nums">{pct(ins.valor, et.valor)}%</span>
                        <span className="w-20 text-right text-xs text-slate-400 tabular-nums">{pct(ins.valor, total)}%</span>
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}

      <div className="flex items-center px-4 py-2.5 bg-slate-50 font-medium border-t">
        <span className="flex-1 text-sm text-slate-700">Total do projeto</span>
        <span className="w-24 text-right text-xs text-slate-300">—</span>
        <span className="w-32 text-right text-sm text-[#1B3A5C] tabular-nums">{formatCurrency(total)}</span>
        <span className="w-20 text-right text-xs text-slate-300">—</span>
        <span className="w-20 text-right text-xs text-slate-400">100%</span>
      </div>
    </div>
  );
}