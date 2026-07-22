import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';
import { TrendingDown } from 'lucide-react';

export default function AmortizacaoDialog({ contrato, saldoDevedor, open, onOpenChange, onAmortized }) {
  const [pendingParcels, setPendingParcels] = useState([]);
  const [valor, setValor] = useState(0);
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);
  const [modalidade, setModalidade] = useState('reduzir_prazo');
  const [descricao, setDescricao] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && contrato) {
      const load = async () => {
        const parcs = await base44.entities.Parcela.filter({ contrato_id: contrato.id });
        const pending = parcs
          .filter(p => p.status === 'pendente' || p.status === 'atrasada')
          .filter(p => p.numero_parcela >= 1 && p.numero_parcela < 500)
          .sort((a, b) => a.numero_parcela - b.numero_parcela);
        setPendingParcels(pending);
        setValor(0);
        setData(new Date().toISOString().split('T')[0]);
        setModalidade('reduzir_prazo');
        setDescricao('');
      };
      load();
    }
  }, [open, contrato]);

  const totalPendente = pendingParcels.reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);
  const limiteDisponivel = (saldoDevedor != null && saldoDevedor > 0) ? saldoDevedor : totalPendente;

  const handleConfirm = async () => {
    const val = Number(valor) || 0;
    if (val <= 0) { alert('Informe um valor válido.'); return; }
    if (val > limiteDisponivel) { alert('O valor da amortização não pode ser maior que o saldo devedor do contrato.'); return; }
    setSaving(true);
    try {
      const allParcs = await base44.entities.Parcela.filter({ contrato_id: contrato.id });
      const amortNums = allParcs
        .filter(p => p.numero_parcela >= 500 && p.numero_parcela < 900)
        .map(p => p.numero_parcela);
      const nextAmortNum = (amortNums.length > 0 ? Math.max(...amortNums) : 499) + 1;

      await base44.entities.Parcela.create({
        contrato_id: contrato.id,
        empresa_id: contrato.empresa_id || '',
        empreendimento_id: contrato.empreendimento_id || '',
        comprador_id: contrato.comprador_id || '',
        numero_parcela: nextAmortNum,
        valor_original: val,
        valor_atualizado: val,
        valor_pago: val,
        data_vencimento: data,
        data_pagamento: data,
        status: 'paga',
        indice_id: contrato.indice_id || '',
        mes_base_indice: contrato.data_assinatura?.slice(0, 7) || '',
        descricao: descricao.trim() || undefined,
      });

      if (modalidade === 'reduzir_prazo') {
        let remaining = val;
        const toDelete = [];
        for (let i = pendingParcels.length - 1; i >= 0 && remaining > 0.01; i--) {
          const p = pendingParcels[i];
          const pVal = p.valor_atualizado || p.valor_original || 0;
          if (pVal <= remaining + 0.01) {
            toDelete.push(p.id);
            remaining -= pVal;
          } else {
            const newVal = Math.round((pVal - remaining) * 100) / 100;
            await base44.entities.Parcela.update(p.id, {
              valor_original: newVal,
              valor_atualizado: newVal,
            });
            remaining = 0;
          }
        }
        if (toDelete.length > 0) {
          await base44.entities.Parcela.deleteMany({ id: { $in: toDelete } });
        }
      } else {
        const ratio = Math.min(1, val / totalPendente);
        const updates = pendingParcels.map(p => {
          const pVal = p.valor_atualizado || p.valor_original || 0;
          const newVal = Math.round((pVal * (1 - ratio)) * 100) / 100;
          return { id: p.id, valor_original: newVal, valor_atualizado: newVal };
        });
        if (updates.length > 0) {
          await base44.entities.Parcela.bulkUpdate(updates);
        }
      }

      onOpenChange(false);
      if (onAmortized) onAmortized();
    } catch (e) {
      console.error(e);
      alert('Erro ao processar amortização: ' + (e.message || e));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-blue-500" />
            Amortização Extraordinária
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500">
          Contrato <strong>{contrato?.numero_contrato}</strong>
        </p>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2">
            <Label>Saldo Devedor (disponível para amortização)</Label>
            <div className="text-lg font-bold text-slate-700">{formatCurrency(limiteDisponivel)}</div>
          </div>
          <div>
            <Label>Valor da Amortização</Label>
            <MoneyInput value={valor} onChange={v => setValor(v)} />
          </div>
          <div>
            <Label>Data</Label>
            <Input type="date" value={data} onChange={e => setData(e.target.value)} />
          </div>
          {pendingParcels.length > 0 ? (
            <div className="col-span-2">
              <Label>Modalidade</Label>
              <Select value={modalidade} onValueChange={setModalidade}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reduzir_prazo">Reduzir Prazo (eliminar parcelas finais)</SelectItem>
                  <SelectItem value="reduzir_parcela">Reduzir Valor das Parcelas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="col-span-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
              Não há parcelas pendentes em aberto. A amortização será registrada como pagamento, abatendo diretamente o saldo devedor.
            </div>
          )}
          <div className="col-span-2">
            <Label>Descrição (opcional)</Label>
            <Input
              value={descricao}
              onChange={e => setDescricao(e.target.value.slice(0, 30))}
              maxLength={30}
              placeholder="Breve relato sobre a amortização"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">{descricao.length}/30 caracteres — será exibido no extrato</p>
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg p-3 text-xs text-slate-500 space-y-1">
          <p>• A amortização reduz o saldo devedor e será refletida no extrato do contrato.</p>
          {pendingParcels.length > 0 && modalidade === 'reduzir_prazo' && <p>• As últimas parcelas serão eliminadas até cobrir o valor amortizado.</p>}
          {pendingParcels.length > 0 && modalidade === 'reduzir_parcela' && <p>• O valor das parcelas restantes será reduzido proporcionalmente.</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleConfirm} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
            {saving ? 'Processando...' : 'Confirmar Amortização'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}