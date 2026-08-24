import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import MoneyInput from '@/components/ui/money-input';
import { Loader2, User, Building } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

const emptyForm = {
  data_referencia: todayISO(),
  saldo_conta: 0,
  saldo_renda_fixa: 0,
  saldo_renda_variavel: 0,
  saldo_conta_pf: 0,
  saldo_conta_pj: 0,
  saldo_renda_fixa_pf: 0,
  saldo_renda_fixa_pj: 0,
  saldo_renda_variavel_pf: 0,
  saldo_renda_variavel_pj: 0,
  detalhado_pessoa: false,
  comentario: '',
};

export default function CapitalFormDialog({ open, onOpenChange, onSaved, empresaId, editRecord }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editRecord) {
        setForm({
          data_referencia: editRecord.data_referencia ? editRecord.data_referencia.slice(0, 10) : todayISO(),
          saldo_conta: editRecord.saldo_conta || 0,
          saldo_renda_fixa: editRecord.saldo_renda_fixa || 0,
          saldo_renda_variavel: editRecord.saldo_renda_variavel || 0,
          saldo_conta_pf: editRecord.saldo_conta_pf || 0,
          saldo_conta_pj: editRecord.saldo_conta_pj || 0,
          saldo_renda_fixa_pf: editRecord.saldo_renda_fixa_pf || 0,
          saldo_renda_fixa_pj: editRecord.saldo_renda_fixa_pj || 0,
          saldo_renda_variavel_pf: editRecord.saldo_renda_variavel_pf || 0,
          saldo_renda_variavel_pj: editRecord.saldo_renda_variavel_pj || 0,
          detalhado_pessoa: editRecord.detalhado_pessoa || false,
          comentario: editRecord.comentario || '',
        });
      } else {
        setForm(emptyForm);
      }
    }
  }, [open, editRecord]);

  // Quando detalhado, recalcula os totais a partir de PF/PJ
  const setSplit = (campo, pessoa, valor) => {
    setForm((f) => {
      const next = { ...f, [`saldo_${campo}_${pessoa}`]: valor };
      next[`saldo_${campo}`] = (next[`saldo_${campo}_pf`] || 0) + (next[`saldo_${campo}_pj`] || 0);
      return next;
    });
  };

  const handleSave = async () => {
    if (!form.data_referencia) return;
    setSaving(true);
    try {
      if (editRecord) {
        const atualizado = await base44.entities.CapitalReal.update(editRecord.id, {
          ...form,
          empresa_id: editRecord.empresa_id || empresaId || undefined,
        });
        onSaved(atualizado);
      } else {
        const novo = await base44.entities.CapitalReal.create({
          ...form,
          empresa_id: empresaId || undefined,
        });
        onSaved(novo);
      }
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar: ' + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editRecord ? 'Editar Disponibilidades' : 'Atualizar Disponibilidades'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 py-2">
          <div>
            <Label>Data de Referência *</Label>
            <Input
              type="date"
              value={form.data_referencia}
              onChange={(e) => setForm((f) => ({ ...f, data_referencia: e.target.value }))}
            />
          </div>
          <div className="flex items-center justify-between bg-slate-50 rounded-md p-3">
            <div>
              <p className="text-sm font-medium text-slate-700">Detalhar por Pessoa</p>
              <p className="text-[11px] text-slate-400">Individualizar valores por Pessoa Física/Jurídica (integração patrimonial)</p>
            </div>
            <Switch checked={form.detalhado_pessoa} onCheckedChange={(v) => setForm((f) => ({ ...f, detalhado_pessoa: v }))} />
          </div>

          {form.detalhado_pessoa ? (
            <div className="space-y-4 border border-slate-200 rounded-md p-3 bg-slate-50/50">
              {[
                { key: 'conta', label: 'Saldo em Conta' },
                { key: 'renda_fixa', label: 'Renda Fixa' },
                { key: 'renda_variavel', label: 'Renda Variável' },
              ].map((cat) => (
                <div key={cat.key}>
                  <p className="text-xs font-semibold text-slate-600 mb-1.5">{cat.label} (R$)</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5"><User className="w-3 h-3" /> Física</label>
                      <MoneyInput value={form[`saldo_${cat.key}_pf`]} onChange={(v) => setSplit(cat.key, 'pf', v)} />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5"><Building className="w-3 h-3" /> Jurídica</label>
                      <MoneyInput value={form[`saldo_${cat.key}_pj`]} onChange={(v) => setSplit(cat.key, 'pj', v)} />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 text-right">Total: {formatCurrency(form[`saldo_${cat.key}`] || 0)}</p>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div>
                <Label>Saldo em Conta (R$) *</Label>
                <MoneyInput value={form.saldo_conta} onChange={(v) => setForm((f) => ({ ...f, saldo_conta: v }))} />
              </div>
              <div>
                <Label>Saldo em Aplicações de Renda Fixa (R$) *</Label>
                <MoneyInput value={form.saldo_renda_fixa} onChange={(v) => setForm((f) => ({ ...f, saldo_renda_fixa: v }))} />
              </div>
              <div>
                <Label>Saldo em Aplicações de Renda Variável (R$) *</Label>
                <MoneyInput value={form.saldo_renda_variavel} onChange={(v) => setForm((f) => ({ ...f, saldo_renda_variavel: v }))} />
              </div>
            </>
          )}
          <div>
            <Label>Comentário</Label>
            <Textarea
              rows={3}
              value={form.comentario}
              onChange={(e) => setForm((f) => ({ ...f, comentario: e.target.value }))}
              placeholder="Observações sobre esta atualização..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.data_referencia} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}