import React from 'react';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Package, HardHat, Building2, User, CalendarClock } from 'lucide-react';
import { formatDate } from '@/lib/format';

export default function DiarioEntry({ anotacao, onEdit, onDelete, onReagendar }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
              {formatDate(anotacao.data)}
            </span>
            {anotacao.empreendimento_nome && (
              <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                <Building2 className="w-3 h-3" /> {anotacao.empreendimento_nome}
              </span>
            )}
            {anotacao.fase_obra_nome && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 font-medium">
                {anotacao.fase_obra_nome}
              </span>
            )}
            {anotacao.detalhamento_nome && (
              <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100 font-medium">
                <Package className="w-3 h-3" /> {anotacao.detalhamento_nome}
              </span>
            )}
            {anotacao.fornecedor_nome && (
              <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200 font-medium">
                <HardHat className="w-3 h-3" /> {anotacao.fornecedor_nome}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
            {anotacao.comentario || <span className="text-slate-300">Sem comentário</span>}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {anotacao.autor_nome && (
              <p className="flex items-center gap-1 text-[11px] text-slate-400">
                <User className="w-3 h-3" /> {anotacao.autor_nome}
              </p>
            )}
            {anotacao.notificar && anotacao.data_notificacao && (
              <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 font-medium">
                <CalendarClock className="w-3 h-3" /> Lembrete: {formatDate(anotacao.data_notificacao)}
                <button onClick={() => onReagendar(anotacao)} className="ml-1 text-[#E07B39] hover:underline no-select">Reagendar</button>
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(anotacao)} title="Editar">
            <Pencil className="w-3 h-3 text-slate-500" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onDelete(anotacao)} title="Excluir">
            <Trash2 className="w-3 h-3 text-red-400" />
          </Button>
        </div>
      </div>
    </div>
  );
}