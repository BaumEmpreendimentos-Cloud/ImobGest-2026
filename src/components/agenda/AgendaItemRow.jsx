import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Clock, Calendar, MapPin, TrendingUp, TrendingDown,
  Pencil, Trash2, CheckCircle2, User, CornerDownRight, MessageCircle,
} from 'lucide-react';
import { formatCurrency, formatDateTime, statusColors, statusLabels } from '@/lib/format';

const tipoIcons = {
  vencimento_parcela: Clock,
  vencimento_contrato: Clock,
  reuniao_obra: MapPin,
  vistoria: MapPin,
  compromisso_fornecedor: MapPin,
  postagem_rede_social: Calendar,
  outro: Calendar,
};

const resolucaoLabels = {
  tarefa_concluida: 'Tarefa concluída',
  pagamento_confirmado: 'Pagamento confirmado',
  pagamento_nao_realizado: 'Pagamento não realizado',
  reagendado: 'Reagendado',
};

export default function AgendaItemRow({ item, empName, fornName, onOpen, onEdit, onDelete, onResolve, onToggle, onWhatsApp }) {
  const isEvento = item.source === 'evento';
  const Icon = isEvento ? (tipoIcons[item.tipo] || Calendar) : (item.valorTipo === 'receita' ? TrendingUp : TrendingDown);
  const dt = item.data ? new Date(item.data) : null;
  const isLate = dt && dt.getTime() < Date.now() && item.status === 'pendente';
  const isToday = dt && dt.toDateString() === new Date().toDateString();
  const iconColor = !isEvento
    ? (item.valorTipo === 'receita' ? 'text-green-500' : 'text-red-500')
    : (isLate ? 'text-red-500' : 'text-slate-500');

  return (
    <div
      className={`bg-white rounded-xl border p-4 flex items-start gap-4 hover:shadow-md transition-shadow ${isLate ? 'border-red-200' : 'border-slate-200'} ${item.status === 'concluido' ? 'opacity-60' : ''}`}
    >
      {isEvento && (
        <button
          onClick={() => onToggle(item.raw)}
          title={item.status === 'concluido' ? 'Reabrir' : 'Concluir'}
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${item.status === 'concluido' ? 'bg-green-500 border-green-500' : 'border-slate-300 hover:border-[#E07B39]'}`}
        >
          {item.status === 'concluido' && (
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      )}

      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isLate ? 'bg-red-50' : 'bg-slate-50'}`}>
        <Icon className={`w-4 h-4 ${iconColor}`} />
      </div>

      <div className={`flex-1 min-w-0 ${isEvento ? 'cursor-pointer' : ''}`} onClick={isEvento ? () => onOpen(item.raw) : undefined}>
        <div className="flex items-center gap-2 flex-wrap">
          <p className={`font-medium text-slate-800 ${item.status === 'concluido' ? 'line-through' : ''}`}>{item.titulo}</p>
          {isEvento && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[item.prioridade] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
              {item.prioridade === 'alta' ? 'Alta' : item.prioridade === 'media' ? 'Média' : 'Baixa'}
            </span>
          )}
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${item.valorTipo === 'receita' ? 'bg-green-100 text-green-700' : item.valorTipo === 'despesa' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
            {isEvento ? (statusLabels[item.tipo] || 'Outro') : (item.valorTipo === 'receita' ? 'Receita' : 'Despesa')}
          </span>
          {isLate && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Atrasado</span>
          )}
          {item.resolucao && item.status === 'concluido' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
              {resolucaoLabels[item.resolucao] || item.resolucao}
            </span>
          )}
          {isEvento && item.raw?.whatsapp_lembrete_enviado && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 font-medium">
              Lembrete enviado
            </span>
          )}
          {isEvento && item.raw?.whatsapp_lembrete_erro && (
            <span
              className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium"
              title={item.raw.whatsapp_lembrete_erro}
            >
              Falha no lembrete
            </span>
          )}
          {!isEvento && item.descricao && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">{item.descricao}</span>
          )}
        </div>

        {isEvento && item.descricao && <p className="text-sm text-slate-500 mt-0.5">{item.descricao}</p>}

        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400 flex-wrap">
          {dt && (
            <span className={`flex items-center gap-1 ${isLate ? 'text-red-500 font-medium' : isToday ? 'text-[#E07B39] font-medium' : ''}`}>
              <Clock className="w-3 h-3" /> {formatDateTime(item.data)}
            </span>
          )}
          {isEvento && item.responsavel_nome && (
            <span className="flex items-center gap-1"><User className="w-3 h-3" /> {item.responsavel_nome}</span>
          )}
          {isEvento && item.reagendado_de && (
            <span className="flex items-center gap-1"><CornerDownRight className="w-3 h-3" /> antes {formatDateTime(item.reagendado_de)}</span>
          )}
          {empName(item.empreendimento_id) && <span>{empName(item.empreendimento_id)}</span>}
          {fornName(item.fornecedor_id) && <span>Fornecedor: {fornName(item.fornecedor_id)}</span>}
        </div>
      </div>

      {item.valor != null && (
        <div className="text-right flex-shrink-0 min-w-[100px]">
          <p className={`font-bold ${item.valorTipo === 'receita' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(item.valor)}</p>
          <p className="text-[10px] text-slate-400">{item.valorTipo === 'receita' ? 'A receber' : 'A pagar'}</p>
        </div>
      )}

      <div className="flex flex-col gap-1 flex-shrink-0 items-end">
        {item.status === 'pendente' && (
          <Button
            size="sm"
            onClick={() => onResolve(item)}
            className="bg-[#1B3A5C] hover:bg-[#152d47] text-white h-8"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Resolver
          </Button>
        )}
        {onWhatsApp && (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Enviar lembrete no WhatsApp"
            onClick={() => onWhatsApp(item)}
          >
            <MessageCircle className="w-3.5 h-3.5 text-green-600" />
          </Button>
        )}
        {isEvento && (
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(item.raw)}>
              <Pencil className="w-3.5 h-3.5 text-slate-500" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onDelete(item.raw.id)}>
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}