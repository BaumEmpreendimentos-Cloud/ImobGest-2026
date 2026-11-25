import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import InsumoLancamentoRow from '@/components/financeiro/InsumoLancamentoRow';

export const somaItens = (itens) => (itens || []).reduce(
  (s, i) => s + (Number(i.quantidade) || 0) * (Number(i.valor_unitario) || 0),
  0
);

export default function ItensLancamentoSection({ itens, onChange, detalhamentos, fasesObra, onNovoInsumo, hideAdd, children }) {
  const lista = itens || [];

  const add = () => onChange([...lista, { detalhamento_id: '', quantidade: '', valor_unitario: '' }]);
  const update = (idx, patch) => onChange(lista.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const remove = (idx) => onChange(lista.filter((_, i) => i !== idx));

  return (
    <div className="col-span-2 border-t pt-3 mt-1 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label>Insumos</Label>
        {!hideAdd && (
          <Button type="button" variant="outline" size="sm" onClick={add} className="h-8">
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar insumo
          </Button>
        )}
      </div>

      {children}

      {!hideAdd && lista.map((it, idx) => {
        const det = detalhamentos.find(d => d.id === it.detalhamento_id);
        const fase = fasesObra.find(f => f.id === det?.fase_obra_id);
        return (
          <InsumoLancamentoRow
            key={idx}
            detalhamentoValue={it.detalhamento_id || 'none'}
            detalhamentoOptions={[{ value: 'none', label: '—' }, ...detalhamentos.map(d => ({ value: d.id, label: d.nome }))]}
            onDetalhamentoChange={v => update(idx, { detalhamento_id: v === 'none' ? '' : v })}
            etapaNome={fase ? `${fase.codigo} - ${fase.nome}` : ''}
            onNovoInsumo={onNovoInsumo}
            quantidade={it.quantidade}
            onQuantidadeChange={v => update(idx, { quantidade: v })}
            valorUnitario={it.valor_unitario}
            onValorUnitarioChange={v => update(idx, { valor_unitario: v })}
            onRemove={() => remove(idx)}
          />
        );
      })}
    </div>
  );
}