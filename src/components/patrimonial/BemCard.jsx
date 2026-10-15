import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, BadgeCheck, KeyRound, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format';
import { monthLabel, TIPO_LABELS, PESSOA_LABELS } from '@/lib/patrimonial';

export default function BemCard({ bem, historicos, ocultar, onEdit, onDelete, onVender, podeGerenciar }) {
  const navigate = useNavigate();
  const money = (v) => (ocultar ? '••••••' : formatCurrency(v || 0));
  const isAluguel = !!(bem.empreendimento_id || (bem.comentarios || '').includes('[AUTO-ALUGUEL:'));

  const handleCardClick = () => {
    if (isAluguel && bem.empreendimento_id) {
      navigate(`/empreendimentos/${bem.empreendimento_id}/aluguel`);
    }
  };

  return (
    <div
      className={`bg-white rounded-xl border p-4 flex flex-col gap-3 ${isAluguel ? 'border-[#E07B39]/30 cursor-pointer hover:border-[#E07B39] hover:shadow-sm transition-all' : 'border-slate-200'}`}
      onClick={handleCardClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {isAluguel && <KeyRound className="w-3.5 h-3.5 text-[#E07B39] shrink-0" />}
            <p className="text-sm font-semibold text-slate-800 truncate">{bem.nome}</p>
            {bem.vendido && (
              <span className="inline-flex items-center gap-0.5 text-[9px] font-medium text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                <BadgeCheck className="w-2.5 h-2.5" /> Vendido
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {TIPO_LABELS[bem.tipo] || bem.tipo} · {PESSOA_LABELS[bem.pessoa]} · ref. {monthLabel(bem.mes_referencia)}
            {isAluguel && <span className="text-[#E07B39] font-medium"> · Aluguel</span>}
            {bem.vendido && bem.mes_venda ? ` · venda ${monthLabel(bem.mes_venda)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {podeGerenciar && (
            <>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onEdit(bem); }} title="Editar">
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
              </Button>
              {!bem.vendido && (
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onVender(bem); }} title="Vender">
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onDelete(bem); }} title="Excluir">
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
              </Button>
            </>
          )}
          {isAluguel && <ChevronRight className="w-4 h-4 text-[#E07B39] shrink-0" />}
        </div>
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
    </div>
  );
}