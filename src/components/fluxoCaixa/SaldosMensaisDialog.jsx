import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus } from 'lucide-react';
import { monthLabel } from '@/lib/fluxoCaixa';

export default function SaldosMensaisDialog({ open, onOpenChange, saldos = [], onSaved }) {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRows(saldos.map(s => ({ id: s.id, mes_referencia: s.mes_referencia, valor: s.valor || 0 })));
  }, [open, saldos]);

  const updateRow = (idx, field, value) => {
    setRows(rs => rs.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const addRow = () => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setRows(rs => [...rs, { mes_referencia: key, valor: 0 }]);
  };

  const removeRow = (idx) => {
    setRows(rs => rs.filter((_, i) => i !== idx));
  };

  const salvar = async () => {
    const empresa_id = user?.empresa_id;
    if (!empresa_id) { onOpenChange(false); return; }
    setSaving(true);
    try {
      const existingIds = saldos.map(s => s.id).filter(Boolean);
      if (existingIds.length) {
        await base44.entities.SaldoCaixaMensal.deleteMany({ id: { $in: existingIds } });
      }
      const valid = rows
        .filter(r => r.mes_referencia && r.valor != null && !isNaN(Number(r.valor)))
        .map(r => ({ empresa_id, mes_referencia: r.mes_referencia, valor: Number(r.valor) || 0 }));
      if (valid.length) {
        await base44.entities.SaldoCaixaMensal.bulkCreate(valid);
      }
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Não foi possível salvar os saldos mensais.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Saldos iniciais por período</DialogTitle>
          <DialogDescription>
            Informe o saldo de caixa inicial de meses específicos. Útil para meses anteriores ao saldo atual da empresa ou para redefinir o ponto de partida do fluxo acumulado a partir de um mês.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="flex-1">
                <Input
                  type="month"
                  value={r.mes_referencia || ''}
                  onChange={e => updateRow(i, 'mes_referencia', e.target.value)}
                />
                <span className="text-[11px] text-slate-400">{r.mes_referencia ? monthLabel(r.mes_referencia) : ''}</span>
              </div>
              <Input
                type="number"
                value={r.valor ?? 0}
                onChange={e => updateRow(i, 'valor', e.target.value)}
                className="w-32"
                placeholder="R$"
              />
              <Button variant="ghost" size="icon" onClick={() => removeRow(i)} className="flex-shrink-0">
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          ))}
          {rows.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-4">Nenhum saldo por período cadastrado.</p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={addRow} className="mt-2 w-fit">
          <Plus className="w-4 h-4 mr-1" /> Adicionar período
        </Button>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={saving || !user?.empresa_id} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}