import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/format';
import { CalendarClock, Trash2, Save } from 'lucide-react';

// Carrega parcelas a vencer (mensais + reforços) que podem ser reprogramadas ou excluídas.
function loadReprogramaveis(parcs) {
  const todayStr = new Date().toISOString().split('T')[0];
  return parcs
    .filter(p => p.status === 'pendente' || p.status === 'atrasada')
    .filter(p => (p.numero_parcela >= 1 && p.numero_parcela < 500) || p.numero_parcela >= 900)
    .filter(p => (p.data_vencimento || '') >= todayStr || p.status === 'atrasada')
    .sort((a, b) => a.numero_parcela - b.numero_parcela);
}

const parcelaLabel = (p) => p.numero_parcela >= 900 ? `Reforço #${p.numero_parcela - 900}` : `Parcela #${p.numero_parcela}`;

export default function ReprogramarParcelasDialog({ contrato, open, onOpenChange, onSaved }) {
  const [parcelas, setParcelas] = useState([]);
  const [edicoes, setEdicoes] = useState({}); // { [id]: { data_vencimento, valor_original, valor_atualizado } }
  const [excluirIds, setExcluirIds] = useState({});
  const [justificativa, setJustificativa] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && contrato) {
      const load = async () => {
        const parcs = await base44.entities.Parcela.filter({ contrato_id: contrato.id });
        const reprog = loadReprogramaveis(parcs);
        setParcelas(reprog);
        const eds = {};
        reprog.forEach(p => {
          eds[p.id] = {
            data_vencimento: (p.data_vencimento || '').split('T')[0],
            valor_original: p.valor_original ?? '',
            valor_atualizado: p.valor_atualizado ?? '',
          };
        });
        setEdicoes(eds);
        setExcluirIds({});
        setJustificativa('');
      };
      load();
    }
  }, [open, contrato]);

  const excluirList = parcelas.filter(p => excluirIds[p.id]);
  const totalExcluir = excluirList.reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);

  const toggleExcluir = (id, val) => setExcluirIds(s => ({ ...s, [id]: !!val }));

  const updateField = (id, field, value) => {
    setEdicoes(s => ({ ...s, [id]: { ...s[id], [field]: value } }));
  };

  const handleConfirm = async () => {
    if (!justificativa.trim()) { alert('Informe a justificativa da reprogramação.'); return; }
    if (excluirList.length === 0 && Object.keys(edicoes).length === 0) { alert('Nenhuma alteração realizada.'); return; }

    setSaving(true);
    try {
      // 1. Excluir parcelas marcadas (deleta do banco — some do extrato)
      if (excluirList.length > 0) {
        await base44.entities.Parcela.deleteMany({ id: { $in: excluirList.map(p => p.id) } });
      }
      // 2. Atualizar parcelas com alterações de data/valor (que não foram excluídas)
      const updates = parcelas
        .filter(p => !excluirIds[p.id] && edicoes[p.id])
        .map(p => ({
          id: p.id,
          data_vencimento: edicoes[p.id].data_vencimento,
          valor_original: Number(edicoes[p.id].valor_original) || 0,
          valor_atualizado: Number(edicoes[p.id].valor_atualizado) || 0,
        }));
      if (updates.length > 0) {
        await base44.entities.Parcela.bulkUpdate(updates);
      }
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (e) {
      console.error(e);
      alert('Erro ao reprogramar parcelas: ' + (e.message || e));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#E07B39]" />
            Reprogramar Parcelas
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500">
          Contrato <strong>{contrato?.numero_contrato}</strong> — ajuste datas e valores das parcelas a vencer ou exclua parcelas indevidas.
        </p>

        {parcelas.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">Não há parcelas a vencer neste contrato.</p>
        ) : (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500 uppercase">
              <div className="col-span-3">Parcela</div>
              <div className="col-span-4">Vencimento</div>
              <div className="col-span-3 text-right">Valor (R$)</div>
              <div className="col-span-2 text-center">Excluir</div>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
              {parcelas.map(p => (
                <div key={p.id} className={`grid grid-cols-12 gap-2 px-3 py-2 items-center ${excluirIds[p.id] ? 'bg-red-50/40' : ''}`}>
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-slate-700">{parcelaLabel(p)}</p>
                    <p className="text-[10px] text-slate-400">{formatCurrency(p.valor_atualizado || p.valor_original)}</p>
                  </div>
                  <div className="col-span-4">
                    <Input
                      type="date"
                      value={edicoes[p.id]?.data_vencimento || ''}
                      onChange={e => updateField(p.id, 'data_vencimento', e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="col-span-3">
                    <Input
                      type="number"
                      step="0.01"
                      value={edicoes[p.id]?.valor_atualizado ?? ''}
                      onChange={e => updateField(p.id, 'valor_atualizado', e.target.value)}
                      className="h-8 text-xs text-right"
                    />
                  </div>
                  <div className="col-span-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => toggleExcluir(p.id, !excluirIds[p.id])}
                      className={`h-8 w-8 rounded-md flex items-center justify-center border ${excluirIds[p.id] ? 'bg-red-600 text-white border-red-600' : 'bg-white text-red-500 border-red-200 hover:bg-red-50'}`}
                      title="Excluir parcela"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <Label>Justificativa da Reprogramação *</Label>
          <Textarea
            value={justificativa}
            onChange={e => setJustificativa(e.target.value)}
            placeholder="Informe o motivo da reprogramação/exclusão das parcelas..."
            rows={3}
          />
        </div>

        {excluirList.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">{excluirList.length} parcela(s) marcada(s) para exclusão</span>
              <span className="font-bold text-red-600">{formatCurrency(totalExcluir)}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">As parcelas excluídas serão removidas do banco de dados e não constarão do extrato.</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleConfirm} disabled={saving || parcelas.length === 0} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Processando...' : <><Save className="w-4 h-4 mr-1" /> Confirmar Reprogramação</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}