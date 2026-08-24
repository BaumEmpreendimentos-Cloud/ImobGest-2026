import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import MoneyInput from '@/components/ui/money-input';
import { Loader2 } from 'lucide-react';
import { currentMonthKey, TIPO_LABELS, PESSOA_LABELS } from '@/lib/patrimonial';

export default function VenderBemDialog({ open, onOpenChange, onSaved, bem, empresaId }) {
  const [mesVenda, setMesVenda] = useState(currentMonthKey());
  const [valorVenda, setValorVenda] = useState(0);
  const [comentarios, setComentarios] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && bem) {
      setMesVenda(bem.mes_venda || currentMonthKey());
      setValorVenda(bem.valor_venda || bem.valor_mercado || 0);
      setComentarios(bem.comentarios || '');
    }
  }, [open, bem]);

  const handleSave = async () => {
    if (!bem || !mesVenda) return;
    setSaving(true);
    try {
      const atualizado = await base44.entities.BemPatrimonial.update(bem.id, {
        vendido: true,
        mes_venda: mesVenda,
        valor_venda: valorVenda,
        comentarios,
        empresa_id: bem.empresa_id || empresaId || undefined,
      });
      // Cria histórico final no mês da venda
      await base44.entities.HistoricoBem.create({
        empresa_id: bem.empresa_id || empresaId || undefined,
        bem_id: bem.id,
        pessoa: bem.pessoa,
        tipo: bem.tipo,
        bem_nome: bem.nome,
        mes_referencia: mesVenda,
        valor_mercado: valorVenda,
        dividas_vinculadas: bem.dividas_vinculadas || 0,
        valor_liquido: valorVenda - (bem.dividas_vinculadas || 0),
        origem: 'manual',
      });
      onSaved(atualizado);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Erro ao registrar venda: ' + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  if (!bem) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Vender Bem</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 py-2">
          <div className="bg-slate-50 rounded-md p-3 text-sm">
            <p className="font-semibold text-slate-800">{bem.nome}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {TIPO_LABELS[bem.tipo]} · {PESSOA_LABELS[bem.pessoa]}
            </p>
          </div>
          <div>
            <Label>Mês da Venda *</Label>
            <Input type="month" value={mesVenda} onChange={(e) => setMesVenda(e.target.value)} />
            <p className="text-[11px] text-slate-400 mt-1">
              O bem será apresentado até este mês e depois sairá da lista de bens.
            </p>
          </div>
          <div>
            <Label>Valor da Venda (R$)</Label>
            <MoneyInput value={valorVenda} onChange={setValorVenda} />
          </div>
          <div>
            <Label>Comentários</Label>
            <Textarea
              rows={2}
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
              placeholder="Observações sobre a venda..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !mesVenda} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Confirmar Venda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}