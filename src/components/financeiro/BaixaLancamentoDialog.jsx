import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const formatBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function BaixaLancamentoDialog({ open, onOpenChange, lancamento, onConfirm }) {
  const [dataPagamento, setDataPagamento] = useState('');
  const [conta, setConta] = useState('caixa');

  useEffect(() => {
    if (open) {
      setDataPagamento(new Date().toISOString().split('T')[0]);
      setConta(lancamento?.conta_origem || 'caixa');
    }
  }, [open, lancamento]);

  const isReceita = lancamento?.tipo === 'receita';
  const titulo = isReceita ? 'Recebimento' : 'Pagamento';
  const contaLabel = isReceita ? 'Conta / Destino do recurso' : 'Conta / Origem do recurso';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Baixar {titulo}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="text-sm text-slate-600">
            {lancamento?.descricao} — <strong>{formatBRL(lancamento?.valor)}</strong>
          </div>
          <div>
            <Label>Data do {titulo} *</Label>
            <Input type="date" value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} />
          </div>
          <div>
            <Label>{contaLabel} *</Label>
            <Select value={conta} onValueChange={setConta}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="caixa">Caixa</SelectItem>
                <SelectItem value="banco">Banco</SelectItem>
                <SelectItem value="carteira">Carteira</SelectItem>
                <SelectItem value="outros">Outros</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            disabled={!dataPagamento}
            onClick={() => onConfirm({ data_pagamento: dataPagamento, conta_origem: conta })}
            className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
          >
            Confirmar Baixa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}