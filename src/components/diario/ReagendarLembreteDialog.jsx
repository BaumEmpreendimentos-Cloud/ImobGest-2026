import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CalendarClock } from 'lucide-react';
import { amanha, atualizarLembrete } from '@/lib/lembreteDiario';

export default function ReagendarLembreteDialog({ open, onOpenChange, anotacao, onSaved }) {
  const [data, setData] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setData(anotacao?.data_notificacao || '');
  }, [open, anotacao]);

  const confirmar = async () => {
    if (!data || data < amanha()) {
      alert('Informe uma data futura.');
      return;
    }
    setSaving(true);
    try {
      await base44.entities.DiarioObra.update(anotacao.id, { data_notificacao: data });
      if (anotacao.evento_id) await atualizarLembrete(anotacao.evento_id, data);
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (e) {
      alert('Erro ao reagendar lembrete: ' + (e.message || ''));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#E07B39]" /> Reagendar lembrete
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <p className="text-sm text-slate-500">A nova data atualiza o diário e o compromisso da Agenda.</p>
          <div>
            <Label>Nova data</Label>
            <Input type="date" min={amanha()} value={data} onChange={e => setData(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={confirmar} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Salvando...' : 'Reagendar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}