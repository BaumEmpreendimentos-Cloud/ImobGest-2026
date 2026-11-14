import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, CalendarClock } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { toLocalInput, toDateInput } from '@/lib/voiceAgenda';
import { sincronizarDiarioPeloEvento } from '@/lib/lembreteDiario';

export default function ResolverEventoDialog({ open, onOpenChange, item, user, onResolved }) {
  const [novoData, setNovoData] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !item) return;
    setNovoData(item.source === 'evento' ? toLocalInput(item.data) : toDateInput(item.data));
  }, [open, item]);

  if (!item) return null;

  const hoje = new Date().toISOString().slice(0, 10);

  const rotuloConfirmar = item.source === 'evento'
    ? 'Concluir tarefa'
    : (item.valorTipo === 'receita' ? 'Confirmar recebimento' : 'Confirmar pagamento');

  const confirmar = async () => {
    setSaving(true);
    try {
      if (item.source === 'lancamento') {
        await base44.entities.LancamentoFinanceiro.update(item.raw.id, { status: 'pago', data_pagamento: hoje });
      } else if (item.source === 'parcela') {
        await base44.entities.Parcela.update(item.raw.id, { status: 'paga', data_pagamento: hoje });
      } else {
        await base44.entities.Evento.update(item.raw.id, {
          status: 'concluido',
          resolucao: 'tarefa_concluida',
          data_resolucao: new Date().toISOString(),
          resolvido_por: user?.full_name || user?.email || '',
        });
      }
      onOpenChange(false);
      onResolved();
    } catch (e) {
      alert('Erro ao resolver compromisso: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const reagendar = async () => {
    if (!novoData) { alert('Informe a nova data.'); return; }
    setSaving(true);
    try {
      if (item.source === 'lancamento') {
        const campo = item.raw.data_vencimento ? 'data_vencimento' : 'data_prevista_pagamento';
        await base44.entities.LancamentoFinanceiro.update(item.raw.id, { [campo]: novoData });
      } else if (item.source === 'parcela') {
        await base44.entities.Parcela.update(item.raw.id, { data_vencimento: novoData });
      } else {
        const novaDataHora = new Date(novoData).toISOString();
        await base44.entities.Evento.update(item.raw.id, {
          data_hora: novaDataHora,
          reagendado_de: item.raw.data_hora || null,
          resolucao: 'reagendado',
          data_resolucao: new Date().toISOString(),
          resolvido_por: user?.full_name || user?.email || '',
        });
        if (item.raw.diario_id) {
          await sincronizarDiarioPeloEvento({ diario_id: item.raw.diario_id, data_hora: novaDataHora });
        }
      }
      onOpenChange(false);
      onResolved();
    } catch (e) {
      alert('Erro ao reagendar compromisso: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Resolver compromisso</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-medium text-slate-800">{item.titulo}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatDateTime(item.data)}
              {item.valor != null && ` · ${formatCurrency(item.valor)}`}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 space-y-3">
            <div>
              <Label className="text-xs">Reagendar para</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type={item.source === 'evento' ? 'datetime-local' : 'date'}
                  value={novoData}
                  onChange={(e) => setNovoData(e.target.value)}
                  className="h-9"
                />
                <Button variant="outline" onClick={reagendar} disabled={saving} className="flex-shrink-0">
                  <CalendarClock className="w-4 h-4 mr-1" /> Reagendar
                </Button>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          <Button onClick={confirmar} disabled={saving} className="bg-green-600 hover:bg-green-700 text-white">
            <CheckCircle2 className="w-4 h-4 mr-1" /> {saving ? 'Salvando...' : rotuloConfirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}