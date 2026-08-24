import React from 'react';
import { Pencil, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format';
import { monthLabel, TIPO_LABELS } from '@/lib/patrimonial';
import EvolucaoBemChart from './EvolucaoBemChart';

export default function BemCard({ bem, historicos, ocultar, onEdit, podeGerenciar }) {
  const money = (v) => (ocultar ? '••••••' : formatCurrency(v || 0));
  const histDoBem = (historicos || []).filter((h) => h.bem_id === bem.id);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">{bem.nome}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {TIPO_LABELS[bem.tipo] || bem.tipo} · ref. {monthLabel(bem.mes_referencia)}
          </p>
        </div>
        {podeGerenciar && (
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => onEdit(bem)}>
            <Pencil className="w-3.5 h-3.5 text-slate-500" />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-slate-400">Mercado</p>
          <p className="font-medium text-slate-700 tabular-nums">{money(bem.valor_mercado)}</p>
        </div>
        <div>
          <p className="text-slate-400">Dívidas</p>
          <p className="font-medium text-red-500 tabular-nums">{money(bem.dividas_vinculadas)}</p>
        </div>
        <div>
          <p className="text-slate-400">Líquido</p>
          <p className="font-bold text-slate-800 tabular-nums">{money(bem.valor_liquido)}</p>
        </div>
      </div>
      <div className="border-t border-slate-100 pt-2">
        <p className="text-[10px] text-slate-400 mb-1 flex items-center gap-1">
          <TrendingUp className="w-3 h-3" /> Evolução ({histDoBem.length} meses)
        </p>
        <EvolucaoBemChart historicos={histDoBem} ocultar={ocultar} />
      </div>
    </div>
  );
}