import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Bell, BellRing, CalendarClock, CheckCheck } from 'lucide-react';
import {
  notificacoesSuportadas,
  notificacoesAtivas,
  ativarNotificacoesSite,
  desativarNotificacoesSite,
} from '@/lib/pushSite';

const formatarData = (valor) => {
  if (!valor) return '';
  try {
    return new Date(valor).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return '';
  }
};

export default function AlertasAgendaPanel() {
  const { user } = useAuth();
  const [alertas, setAlertas] = useState([]);
  const [ativo, setAtivo] = useState(() => notificacoesAtivas());
  const [processando, setProcessando] = useState(false);

  const carregar = useCallback(async () => {
    if (!user?.id) return;
    try {
      const lista = await base44.entities.Notificacao.filter(
        { lida: false, evento_id: { $exists: true } },
        '-data',
        20
      );
      setAlertas(lista);
    } catch (e) {
      setAlertas([]);
    }
  }, [user?.id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!user?.id) return;
    const unsubscribe = base44.entities.Notificacao.subscribe(() => {
      carregar();
    });
    return unsubscribe;
  }, [user?.id, carregar]);

  const alternar = async () => {
    if (ativo) {
      desativarNotificacoesSite();
      setAtivo(false);
      return;
    }
    setProcessando(true);
    const resultado = await ativarNotificacoesSite();
    setProcessando(false);
    if (resultado.ok) {
      setAtivo(true);
    } else if (resultado.motivo === 'bloqueado') {
      alert('As notificações estão bloqueadas neste navegador. Libere no ícone de cadeado, ao lado do endereço do site, e tente novamente.');
    } else if (resultado.motivo === 'negado') {
      alert('Permissão de notificações não concedida.');
    } else {
      alert('Este navegador não permite notificações do site.');
    }
  };

  const marcarTodasLidas = async () => {
    setProcessando(true);
    try {
      await base44.entities.Notificacao.updateMany(
        { lida: false, evento_id: { $exists: true } },
        { $set: { lida: true } }
      );
      setAlertas([]);
    } finally {
      setProcessando(false);
    }
  };

  const suportado = notificacoesSuportadas();

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${ativo ? 'bg-orange-100 text-[#E07B39]' : 'bg-slate-100 text-slate-400'}`}>
            {ativo ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">Notificações no site</p>
            <p className="text-xs text-slate-500">
              {!suportado
                ? 'Este navegador não permite notificações do site.'
                : ativo
                  ? 'Ativo — você é avisado no navegador quando o compromisso chega na hora.'
                  : 'Ative para receber um aviso do navegador quando o compromisso chegar na hora.'}
            </p>
          </div>
        </div>
        {suportado && (
          <Button
            size="sm"
            variant={ativo ? 'outline' : 'default'}
            onClick={alternar}
            disabled={processando}
            className={ativo ? '' : 'bg-[#E07B39] hover:bg-[#c96a2e] text-white'}
          >
            {ativo ? 'Desativar' : 'Ativar notificações'}
          </Button>
        )}
      </div>

      {alertas.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Alertas não lidos ({alertas.length})
            </p>
            <button
              onClick={marcarTodasLidas}
              disabled={processando}
              className="text-xs text-[#1B3A5C] hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Marcar como lidas
            </button>
          </div>
          <div className="space-y-1.5">
            {alertas.map((a) => (
              <div key={a.id} className="flex items-start gap-2 text-sm text-slate-700">
                <CalendarClock className="w-4 h-4 text-[#E07B39] mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="truncate">{a.titulo}</p>
                  <p className="text-[11px] text-slate-400">
                    {a.descricao || formatarData(a.data)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}