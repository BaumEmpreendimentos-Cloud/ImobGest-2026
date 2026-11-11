import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Wrench, Loader2, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';
import { ESTOQUE_ID } from '@/lib/estoqueConstants';

export default function AjusteEstoqueDialog({ open, onOpenChange, item, onSaved }) {
  const [sentido, setSentido] = useState('entrada');
  const [quantidade, setQuantidade] = useState('');
  const [valorUnitario, setValorUnitario] = useState(0);
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSentido('entrada');
    setQuantidade('');
    setValorUnitario(Number(item?.valor_unitario) || 0);
    setData(new Date().toISOString().split('T')[0]);
    setMotivo('');
  }, [open, item]);

  const qtd = Number(quantidade) || 0;
  const valorTotal = Math.round(qtd * (Number(valorUnitario) || 0) * 100) / 100;
  const saldoAtual = Number(item?.saldo) || 0;
  const saldoFinal = sentido === 'entrada' ? saldoAtual + qtd : saldoAtual - qtd;

  const canSave = !!item?.detalhamento_id && qtd > 0 && !!motivo.trim() && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const empresaId = item?.lancamentos?.find(l => l.empresa_id)?.empresa_id || undefined;
      await base44.entities.LancamentoFinanceiro.create({
        tipo: sentido === 'entrada' ? 'despesa' : 'receita',
        categoria: 'ajuste_estoque',
        empreendimento_id: ESTOQUE_ID,
        descricao: `Ajuste de estoque: ${item.detalhamento_nome} (${qtd} un) | Obs: ${motivo.trim()}`,
        valor: valorTotal,
        data_vencimento: data,
        data_pagamento: data,
        status: 'pago',
        condicao_pagamento: 'a_vista',
        conta_origem: 'caixa',
        quantidade: qtd,
        valor_unitario: Number(valorUnitario) || 0,
        detalhamento_id: item.detalhamento_id,
        detalhamento_nome: item.detalhamento_nome,
        fase_obra_id: item.fase_obra_id || undefined,
        fase_obra_nome: item.fase_obra_nome || undefined,
        empresa_id: empresaId,
      });
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (e) {
      console.error('Erro ao ajustar estoque:', e);
      alert('Erro ao registrar o ajuste. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#E07B39]" />
            Ajuste de Estoque
          </DialogTitle>
          <DialogDescription>
            Corrija o saldo de <strong>{item?.detalhamento_nome}</strong> registrando uma entrada ou saída manual.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSentido('entrada')}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${sentido === 'entrada' ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
            >
              <ArrowUpCircle className="w-4 h-4" /> Entrada
            </button>
            <button
              type="button"
              onClick={() => setSentido('saida')}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${sentido === 'saida' ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
            >
              <ArrowDownCircle className="w-4 h-4" /> Saída
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Quantidade *</Label>
              <Input
                type="number"
                step="any"
                min="0"
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Valor Unitário</Label>
              <MoneyInput value={valorUnitario} onChange={setValorUnitario} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Data</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Motivo do ajuste *</Label>
            <Textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={2}
              placeholder="Ex.: contagem física, perda, avaria..."
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Saldo atual</span>
              <span className="font-medium">{saldoAtual.toLocaleString('pt-BR')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Saldo após ajuste</span>
              <span className={`font-bold ${saldoFinal < 0 ? 'text-red-600' : 'text-[#1B3A5C]'}`}>
                {saldoFinal.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Valor do ajuste</span>
              <span className="font-bold text-[#1B3A5C]">{formatCurrency(valorTotal)}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={!canSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando...</> : <><Wrench className="w-4 h-4 mr-2" /> Confirmar Ajuste</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}