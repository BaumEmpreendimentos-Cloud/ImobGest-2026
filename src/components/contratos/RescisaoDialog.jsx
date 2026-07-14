import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';
import { ShieldAlert } from 'lucide-react';

export default function RescisaoDialog({ contrato, open, onOpenChange, onRescinded }) {
  const [valorRecebido, setValorRecebido] = useState(0);
  const [valorMulta, setValorMulta] = useState(0);
  const [valorDevolvido, setValorDevolvido] = useState(0);
  const [dataRescisao, setDataRescisao] = useState(new Date().toISOString().split('T')[0]);
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && contrato) {
      const loadRecebido = async () => {
        const parcs = await base44.entities.Parcela.filter({ contrato_id: contrato.id });
        const recebido = parcs
          .filter(p => p.status === 'paga')
          .reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
        setValorRecebido(recebido);
        setValorDevolvido(Math.max(0, recebido));
        setValorMulta(0);
        setMotivo('');
        setDataRescisao(new Date().toISOString().split('T')[0]);
      };
      loadRecebido();
    }
  }, [open, contrato]);

  const handleConfirm = async () => {
    if (!confirm('Confirmar rescisão deste contrato? Esta ação é irreversível.')) return;
    setSaving(true);
    try {
      // 1. Update contract status
      await base44.entities.Contrato.update(contrato.id, {
        status: 'rescindido',
        valor_multa: Number(valorMulta) || 0,
        valor_devolvido: Number(valorDevolvido) || 0,
        valor_recebido_rescisao: Number(valorRecebido) || 0,
        data_rescisao: dataRescisao,
        motivo_rescisao: motivo,
      });

      // 2. Unit back to available
      if (contrato.unidade_id) {
        await base44.entities.Unidade.update(contrato.unidade_id, { status: 'disponivel' });
      }

      // 3. Delete only pending parcels (keep paid ones for history)
      await base44.entities.Parcela.deleteMany({ contrato_id: contrato.id, status: 'pendente' });
      await base44.entities.Parcela.deleteMany({ contrato_id: contrato.id, status: 'atrasada' });

      // 4. Create financial entries for the distrato
      let empId = contrato.empreendimento_id;
      if (!empId && contrato.unidade_id) {
        try {
          const uni = await base44.entities.Unidade.get(contrato.unidade_id);
          empId = uni?.empreendimento_id || '';
        } catch (e) { empId = ''; }
      }
      const prefix = `DIS${contrato.numero_contrato}`;
      const baseLanc = {
        empreendimento_id: empId || '',
        categoria: 'vendas',
        comprador_id: contrato.comprador_id || '',
        contrato_id: contrato.id,
        data_vencimento: dataRescisao,
        data_pagamento: dataRescisao,
        status: 'pago',
      };
      const lancamentos = [];
      // 4a. Debit: estorno de valores recebidos
      if (Number(valorRecebido) > 0) {
        lancamentos.push({ ...baseLanc, tipo: 'despesa', descricao: `${prefix} — Estorno de valores recebidos (Distrato)`, valor: Number(valorRecebido) });
      }
      // 4b. Credit: multa rescisória retida
      if (Number(valorMulta) > 0) {
        lancamentos.push({ ...baseLanc, tipo: 'receita', descricao: `${prefix} — Multa rescisória retida`, valor: Number(valorMulta) });
      }
      // 4c. Debit: devolução ao comprador
      if (Number(valorDevolvido) > 0) {
        lancamentos.push({ ...baseLanc, tipo: 'despesa', descricao: `${prefix} — Devolução ao comprador`, valor: Number(valorDevolvido) });
      }
      if (lancamentos.length > 0) {
        await base44.entities.LancamentoFinanceiro.bulkCreate(lancamentos);
      }

      onOpenChange(false);
      if (onRescinded) onRescinded();
    } catch (e) {
      console.error(e);
      alert('Erro ao rescindir contrato: ' + (e.message || e));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Rescisão Contratual
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500">
          Contrato <strong>{contrato?.numero_contrato}</strong> — {formatCurrency(contrato?.valor_total || 0)}
        </p>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div>
            <Label>Valor Recebido</Label>
            <MoneyInput value={valorRecebido} onChange={() => {}} disabled />
          </div>
          <div>
            <Label>Data da Rescisão</Label>
            <Input type="date" value={dataRescisao} onChange={e => setDataRescisao(e.target.value)} />
          </div>
          <div>
            <Label>Multa Rescisória</Label>
            <MoneyInput value={valorMulta} onChange={v => {
              setValorMulta(v);
              setValorDevolvido(Math.max(0, Number(valorRecebido) - Number(v)));
            }} />
          </div>
          <div>
            <Label>Valor a Devolver</Label>
            <MoneyInput value={valorDevolvido} onChange={() => {}} disabled />
          </div>
          <div className="col-span-2">
            <Label>Motivo da Rescisão</Label>
            <Textarea rows={2} value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Descreva o motivo..." />
          </div>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 space-y-1">
          <p>• O imóvel retornará ao estoque como disponível.</p>
          <p>• As parcelas pendentes serão excluídas (pagas permanecem no histórico).</p>
          <p>• Serão criados lançamentos financeiros com prefixo <strong>DIS{contrato?.numero_contrato}</strong>: estorno dos valores recebidos (débito), multa rescisória (crédito) e devolução ao comprador (débito).</p>
          <p>• O contrato permanece no sistema para consulta no extrato.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleConfirm} disabled={saving} className="bg-red-600 hover:bg-red-700 text-white">
            {saving ? 'Processando...' : 'Confirmar Rescisão'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}