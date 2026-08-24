import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MoneyInput from '@/components/ui/money-input';
import { Loader2, Lock } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { currentMonthKey, liquidezPessoa, TIPO_LABELS, PESSOA_LABELS } from '@/lib/patrimonial';

export default function BemPatrimonialFormDialog({ open, onOpenChange, onSaved, empresaId, editBem, capitais }) {
  const [form, setForm] = useState({
    pessoa: 'fisica',
    tipo: 'imovel',
    nome: '',
    mes_referencia: currentMonthKey(),
    valor_mercado: 0,
    dividas_vinculadas: 0,
    comentarios: '',
  });
  const [saving, setSaving] = useState(false);

  const ultimoCapital = capitais?.[0] || null;
  const isLiquidez = form.tipo === 'liquidez';
  const valorLiquido = (form.valor_mercado || 0) - (form.dividas_vinculadas || 0);

  useEffect(() => {
    if (open) {
      if (editBem) {
        setForm({
          pessoa: editBem.pessoa || 'fisica',
          tipo: editBem.tipo || 'imovel',
          nome: editBem.nome || '',
          mes_referencia: editBem.mes_referencia || currentMonthKey(),
          valor_mercado: editBem.valor_mercado || 0,
          dividas_vinculadas: editBem.dividas_vinculadas || 0,
          comentarios: editBem.comentarios || '',
        });
      } else {
        setForm({
          pessoa: 'fisica',
          tipo: 'imovel',
          nome: '',
          mes_referencia: currentMonthKey(),
          valor_mercado: 0,
          dividas_vinculadas: 0,
          comentarios: '',
        });
      }
    }
  }, [open, editBem]);

  // Para liquidez, o valor de mercado vem da Gestão de Capital
  useEffect(() => {
    if (isLiquidez) {
      const v = liquidezPessoa(ultimoCapital, form.pessoa);
      setForm((f) => ({ ...f, valor_mercado: v }));
    }
  }, [isLiquidez, form.pessoa, ultimoCapital]);

  const handleSave = async () => {
    if (!form.nome || !form.mes_referencia) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        valor_liquido: valorLiquido,
        ativo: editBem?.ativo ?? true,
        empresa_id: editBem?.empresa_id || empresaId || undefined,
      };
      let bem;
      if (editBem) {
        bem = await base44.entities.BemPatrimonial.update(editBem.id, payload);
        // Se a pessoa foi alterada, atualiza o histórico vinculado
        if (editBem.pessoa && editBem.pessoa !== form.pessoa) {
          try {
            const histDoBem = await base44.entities.HistoricoBem.filter({ bem_id: editBem.id }, '-mes_referencia', 500);
            if (histDoBem && histDoBem.length) {
              await base44.entities.HistoricoBem.bulkUpdate(
                histDoBem.map((h) => ({ id: h.id, pessoa: form.pessoa }))
              );
            }
          } catch (err) {
            console.error('Erro ao atualizar pessoa no histórico:', err);
          }
        }
      } else {
        bem = await base44.entities.BemPatrimonial.create(payload);
      }
      // Cria registro de histórico para o mês de referência (evolução)
      await base44.entities.HistoricoBem.create({
        empresa_id: payload.empresa_id,
        bem_id: bem.id,
        pessoa: bem.pessoa,
        tipo: bem.tipo,
        bem_nome: bem.nome,
        mes_referencia: bem.mes_referencia,
        valor_mercado: bem.valor_mercado,
        dividas_vinculadas: bem.dividas_vinculadas,
        valor_liquido: bem.valor_liquido,
        origem: isLiquidez ? 'liquidez' : 'manual',
      });
      onSaved(bem);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar bem: ' + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editBem ? 'Editar Bem' : 'Inclusão de Bens'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Pessoa *</Label>
              <Select value={form.pessoa} onValueChange={(v) => setForm((f) => ({ ...f, pessoa: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PESSOA_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo *</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm((f) => ({ ...f, tipo: v }))} disabled={!!editBem}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TIPO_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Bem *</Label>
            <Input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Identificação do bem (ex.: Apartamento Centro, Veículo, etc.)"
            />
          </div>
          <div>
            <Label>Mês de Referência *</Label>
            <Input
              type="month"
              value={form.mes_referencia}
              onChange={(e) => setForm((f) => ({ ...f, mes_referencia: e.target.value }))}
            />
          </div>
          <div>
            <Label>Valor de Mercado (R$) {isLiquidez && <span className="text-xs text-slate-400">(auto: Gestão de Capital)</span>}</Label>
            <MoneyInput
              value={form.valor_mercado}
              onChange={(v) => !isLiquidez && setForm((f) => ({ ...f, valor_mercado: v }))}
              disabled={isLiquidez}
            />
            {isLiquidez && (
              <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Valor obtido da Gestão de Capital ({PESSOA_LABELS[form.pessoa]})
              </p>
            )}
          </div>
          <div>
            <Label>Dívidas Vinculadas (R$)</Label>
            <MoneyInput
              value={form.dividas_vinculadas}
              onChange={(v) => setForm((f) => ({ ...f, dividas_vinculadas: v }))}
            />
          </div>
          <div className="bg-slate-50 rounded-md p-3 flex items-center justify-between">
            <span className="text-sm text-slate-500">Valor Líquido</span>
            <span className="text-lg font-bold text-slate-800">{formatCurrency(valorLiquido)}</span>
          </div>
          <div>
            <Label>Comentários</Label>
            <Textarea
              rows={3}
              value={form.comentarios}
              onChange={(e) => setForm((f) => ({ ...f, comentarios: e.target.value }))}
              placeholder="Observações sobre o bem..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.nome || !form.mes_referencia} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}