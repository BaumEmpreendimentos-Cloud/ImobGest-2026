import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { formatDateTime, statusLabels } from '@/lib/format';

export default function EventoDetailDialog({ open, onOpenChange, evento, onSaved }) {
  const [comentarios, setComentarios] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (evento) setComentarios(evento.comentarios || '');
  }, [evento]);

  if (!evento) return null;

  const hasUnsavedComments = comentarios !== (evento.comentarios || '');

  const handleSaveComentarios = async () => {
    setSaving(true);
    try {
      await base44.entities.Evento.update(evento.id, { comentarios });
      onSaved();
    } catch (e) {
      alert('Erro ao salvar comentários.');
    }
    setSaving(false);
  };

  const toggleConcluido = async () => {
    const newStatus = evento.status === 'concluido' ? 'pendente' : 'concluido';
    setSaving(true);
    try {
      const payload = { status: newStatus };
      if (newStatus === 'concluido') {
        payload.resolucao = 'tarefa_concluida';
        payload.data_resolucao = new Date().toISOString();
      }
      if (hasUnsavedComments) payload.comentarios = comentarios;
      await base44.entities.Evento.update(evento.id, payload);
      onSaved();
    } catch (e) {
      alert('Erro ao atualizar status.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{evento.titulo}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] px-2 py-0.5 rounded-full border font-medium bg-slate-100 text-slate-500">
              {statusLabels[evento.tipo] || 'Outro'}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
              {evento.prioridade === 'alta' ? 'Alta' : evento.prioridade === 'media' ? 'Média' : 'Baixa'} prioridade
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${evento.status === 'concluido' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {evento.status === 'concluido' ? 'Concluído' : 'Pendente'}
            </span>
          </div>
          {evento.data_hora && (
            <p className="text-sm text-slate-500"><strong>Data:</strong> {formatDateTime(evento.data_hora)}</p>
          )}
          {evento.descricao && (
            <p className="text-sm text-slate-600">{evento.descricao}</p>
          )}
          <div>
            <Label>Comentários</Label>
            <Textarea
              rows={6}
              value={comentarios}
              onChange={e => setComentarios(e.target.value)}
              placeholder="Adicione comentários sobre este compromisso..."
            />
          </div>
        </div>
        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <Button
            variant={evento.status === 'concluido' ? 'outline' : 'default'}
            onClick={toggleConcluido}
            disabled={saving}
            className={evento.status !== 'concluido' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}
          >
            {evento.status === 'concluido' ? <RotateCcw className="w-4 h-4 mr-1" /> : <CheckCircle2 className="w-4 h-4 mr-1" />}
            {evento.status === 'concluido' ? 'Reabrir' : 'Concluir'}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
            <Button onClick={handleSaveComentarios} disabled={saving || !hasUnsavedComments} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
              Salvar Comentários
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}