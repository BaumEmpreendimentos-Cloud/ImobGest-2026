import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowRightLeft, Loader2 } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import { formatCurrency } from '@/lib/format';
import { getEmpresaId } from '@/lib/empresaContext';
import { ESTOQUE_ID, ESTOQUE_LABEL, ESTOQUE_OPTION } from '@/lib/estoqueConstants';

export default function TransferenciaInsumosDialog({ open, onOpenChange, empreendimentos, detalhamentos, fasesObra, onSaved }) {
  const [origemId, setOrigemId] = useState('');
  const [destinoId, setDestinoId] = useState('');
  const [detalhamentoId, setDetalhamentoId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [valorUnitario, setValorUnitario] = useState(0);
  const [dataVencimento, setDataVencimento] = useState(new Date().toISOString().split('T')[0]);
  const [observacoes, setObservacoes] = useState('');
  const [saving, setSaving] = useState(false);
  const [buscandoPreco, setBuscandoPreco] = useState(false);

  // Reset ao fechar
  useEffect(() => {
    if (!open) {
      setOrigemId(''); setDestinoId(''); setDetalhamentoId('');
      setQuantidade(''); setValorUnitario(0); setObservacoes('');
      setDataVencimento(new Date().toISOString().split('T')[0]);
    }
  }, [open]);

  // Ao selecionar o insumo, busca o último preço na lista de materiais
  useEffect(() => {
    if (!detalhamentoId) { setValorUnitario(0); return; }
    let cancelled = false;
    (async () => {
      setBuscandoPreco(true);
      try {
        const empresaId = getEmpresaId();
        const mats = await base44.entities.Material.filter({ detalhamento_id: detalhamentoId });
        const mat = (mats || []).find(m => !empresaId || m.empresa_id === empresaId) || (mats || [])[0];
        if (!cancelled && mat && mat.valor_unitario_ultima_compra) {
          setValorUnitario(Number(mat.valor_unitario_ultima_compra) || 0);
        }
      } catch (e) {
        console.error('Erro ao buscar preço do material:', e);
      } finally {
        if (!cancelled) setBuscandoPreco(false);
      }
    })();
    return () => { cancelled = true; };
  }, [detalhamentoId]);

  const qtd = Number(quantidade) || 0;
  const valorTotal = Math.round((qtd * (Number(valorUnitario) || 0)) * 100) / 100;

  const detalh = detalhamentoId ? detalhamentos.find(d => d.id === detalhamentoId) : null;
  const fase = detalh?.fase_obra_id ? fasesObra.find(f => f.id === detalh.fase_obra_id) : null;
  const empOrigem = origemId === ESTOQUE_ID ? { id: ESTOQUE_ID, nome: ESTOQUE_LABEL } : empreendimentos.find(e => e.id === origemId);
  const empDestino = destinoId === ESTOQUE_ID ? { id: ESTOQUE_ID, nome: ESTOQUE_LABEL } : empreendimentos.find(e => e.id === destinoId);

  const canSave = origemId && destinoId && detalhamentoId && qtd > 0 && valorTotal > 0 && origemId !== destinoId && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    if (origemId === destinoId) { alert('Projeto de origem e destino devem ser diferentes.'); return; }

    const empresaId = getEmpresaId() || (empOrigem && empOrigem.empresa_id) || (empDestino && empDestino.empresa_id) || null;
    if (!empresaId) { alert('Não foi possível determinar a empresa.'); return; }

    const transferenciaId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `transf_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const detalhNome = detalh ? detalh.nome : '';
    const faseNome = fase ? `${fase.codigo} - ${fase.nome}` : undefined;
    const descBase = `Transferência de insumo: ${detalhNome} (${qtd} un)`;
    const descOrigem = `${descBase} → ${empDestino?.nome || 'destino'}`;
    const descDestino = `${descBase} ← ${empOrigem?.nome || 'origem'}`;
    const obs = observacoes ? ` | Obs: ${observacoes}` : '';

    const baseLanc = {
      categoria: 'transferencia',
      data_vencimento: dataVencimento,
      data_pagamento: dataVencimento,
      status: 'pago',
      detalhamento_id: detalhamentoId,
      detalhamento_nome: detalhNome,
      fase_obra_id: detalh?.fase_obra_id || undefined,
      fase_obra_nome: faseNome,
      condicao_pagamento: 'a_vista',
      conta_origem: 'caixa',
      empresa_id: empresaId,
      quantidade: qtd,
      valor_unitario: Number(valorUnitario) || 0,
      transferencia_id: transferenciaId,
    };

    const lancamentoDebito = {
      ...baseLanc,
      tipo: 'despesa',
      empreendimento_id: destinoId,
      descricao: descDestino + obs,
      valor: valorTotal,
    };

    const lancamentoCredito = {
      ...baseLanc,
      tipo: 'receita',
      empreendimento_id: origemId,
      descricao: descOrigem + obs,
      valor: valorTotal,
    };

    setSaving(true);
    try {
      await base44.entities.LancamentoFinanceiro.bulkCreate([lancamentoDebito, lancamentoCredito]);
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (e) {
      console.error('Erro ao criar transferência:', e);
      alert('Erro ao criar a transferência. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-[#E07B39]" />
            Transferência de Insumos
          </DialogTitle>
          <DialogDescription>
            Transfira materiais entre projetos ou entre estoque e projetos. Será criado um lançamento de despesa no destino e uma receita na origem.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Origem *</Label>
              <SearchableSelect
                value={origemId}
                onValueChange={setOrigemId}
                options={[ESTOQUE_OPTION, ...empreendimentos.map(e => ({ value: e.id, label: e.nome }))]}
                placeholder="Selecione..."
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Destino *</Label>
              <SearchableSelect
                value={destinoId}
                onValueChange={setDestinoId}
                options={[ESTOQUE_OPTION, ...empreendimentos.map(e => ({ value: e.id, label: e.nome }))]}
                placeholder="Selecione..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Insumo *</Label>
            <SearchableSelect
              value={detalhamentoId}
              onValueChange={setDetalhamentoId}
              options={detalhamentos.map(d => ({ value: d.id, label: d.nome }))}
              placeholder="Selecione o insumo..."
            />
            {detalh?.fase_obra_id && (
              <p className="text-[11px] text-muted-foreground">
                Etapa: {fasesObra.find(f => f.id === detalh.fase_obra_id)?.nome || '-'}
              </p>
            )}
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
              <Label className="text-xs font-semibold flex items-center gap-1">
                Valor Unitário
                {buscandoPreco && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
              </Label>
              <MoneyInput
                value={valorUnitario}
                onChange={setValorUnitario}
              />
              <p className="text-[11px] text-muted-foreground">
                {buscandoPreco ? 'Buscando último preço...' : 'Último preço de compra (editável)'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Data</Label>
            <Input
              type="date"
              value={dataVencimento}
              onChange={(e) => setDataVencimento(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Observações (opcional)</Label>
            <Textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={2}
              placeholder="Ex.: Transferência para atender obra X..."
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <span className="text-sm text-muted-foreground">Valor total da transferência</span>
            <span className="text-lg font-bold text-[#1B3A5C]">{formatCurrency(valorTotal)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={!canSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Transferindo...</> : <><ArrowRightLeft className="w-4 h-4 mr-2" /> Confirmar Transferência</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}