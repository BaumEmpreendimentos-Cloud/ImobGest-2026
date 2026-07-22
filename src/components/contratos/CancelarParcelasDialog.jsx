import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency, formatDate } from '@/lib/format';
import { Ban } from 'lucide-react';

export default function CancelarParcelasDialog({ contrato, open, onOpenChange, onCanceled }) {
  const [parcelas, setParcelas] = useState([]);
  const [selecionadas, setSelecionadas] = useState({});
  const [justificativa, setJustificativa] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && contrato) {
      const load = async () => {
        const parcs = await base44.entities.Parcela.filter({ contrato_id: contrato.id });
        const todayStr = new Date().toISOString().split('T')[0];
        const futuras = parcs
          .filter(p => p.status === 'pendente' || p.status === 'atrasada')
          .filter(p => (p.numero_parcela >= 1 && p.numero_parcela < 500) || p.numero_parcela >= 900)
          .filter(p => (p.data_vencimento || '') >= todayStr)
          .sort((a, b) => a.numero_parcela - b.numero_parcela);
        setParcelas(futuras);
        const sel = {};
        futuras.forEach(p => { sel[p.id] = true; });
        setSelecionadas(sel);
        setJustificativa('');
      };
      load();
    }
  }, [open, contrato]);

  const parcelaLabel = (p) => p.numero_parcela >= 900 ? `Reforço #${p.numero_parcela - 900}` : `#${p.numero_parcela}`;

  const selecionadasList = parcelas.filter(p => selecionadas[p.id]);
  const totalSelecionado = selecionadasList.reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);

  const toggleAll = (val) => {
    const sel = {};
    parcelas.forEach(p => { sel[p.id] = val; });
    setSelecionadas(sel);
  };

  const handleConfirm = async () => {
    if (selecionadasList.length === 0) { alert('Selecione ao menos uma parcela para cancelar.'); return; }
    if (!justificativa.trim()) { alert('Informe a justificativa do cancelamento.'); return; }
    setSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const updates = selecionadasList.map(p => ({
        id: p.id,
        status: 'cancelada',
        data_cancelamento: today,
        motivo_cancelamento: justificativa.trim(),
      }));
      await base44.entities.Parcela.bulkUpdate(updates);
      onOpenChange(false);
      if (onCanceled) onCanceled();
    } catch (e) {
      console.error(e);
      alert('Erro ao cancelar parcelas: ' + (e.message || e));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ban className="w-5 h-5 text-red-500" />
            Cancelar Parcelas Futuras
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500">
          Contrato <strong>{contrato?.numero_contrato}</strong> — o valor das parcelas canceladas será adicionado ao saldo devedor.
        </p>

        {parcelas.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">Não há parcelas futuras não pagas neste contrato.</p>
        ) : (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
              <Checkbox
                checked={selecionadasList.length === parcelas.length && parcelas.length > 0}
                onCheckedChange={(v) => toggleAll(!!v)}
              />
              <Label className="text-xs text-slate-500 cursor-pointer">Selecionar todas ({parcelas.length})</Label>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
              {parcelas.map(p => (
                <label key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                  <Checkbox
                    checked={!!selecionadas[p.id]}
                    onCheckedChange={(v) => setSelecionadas(s => ({ ...s, [p.id]: !!v }))}
                  />
                  <span className="text-sm font-medium text-slate-700 w-20">{parcelaLabel(p)}</span>
                  <span className="text-sm text-slate-500 flex-1">{formatDate(p.data_vencimento)}</span>
                  <span className="text-sm tabular-nums text-slate-700">{formatCurrency(p.valor_atualizado || p.valor_original)}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <Label>Justificativa do Cancelamento *</Label>
          <Textarea
            value={justificativa}
            onChange={e => setJustificativa(e.target.value)}
            placeholder="Informe o motivo do cancelamento das parcelas..."
            rows={3}
          />
        </div>

        {selecionadasList.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">{selecionadasList.length} parcela(s) selecionada(s)</span>
              <span className="font-bold text-red-600">{formatCurrency(totalSelecionado)}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Este valor será adicionado ao saldo devedor do contrato.</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleConfirm} disabled={saving || parcelas.length === 0} className="bg-red-600 hover:bg-red-700 text-white">
            {saving ? 'Processando...' : 'Confirmar Cancelamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}