import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import MoneyInput from '@/components/ui/money-input';
import SearchableSelect from '@/components/orcamento/SearchableSelect';

export const somaItens = (itens) => (itens || []).reduce(
  (s, i) => s + (Number(i.quantidade) || 0) * (Number(i.valor_unitario) || 0),
  0
);

export default function ItensLancamentoSection({ itens, onChange, detalhamentos, fasesObra, onNovoInsumo }) {
  const lista = itens || [];

  const add = () => onChange([...lista, { detalhamento_id: '', quantidade: '', valor_unitario: '' }]);
  const update = (idx, patch) => onChange(lista.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const remove = (idx) => onChange(lista.filter((_, i) => i !== idx));

  return (
    <div className="col-span-2 border-t pt-3 mt-1 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label>Outros insumos do lançamento</Label>
        <Button type="button" variant="outline" size="sm" onClick={add} className="h-8">
          <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar insumo
        </Button>
      </div>

      {lista.length === 0 ? (
        <p className="text-xs text-slate-400">
          Opcional. Use quando o lançamento for uma compra com mais de um insumo: o valor total será a soma dos itens.
        </p>
      ) : (
        <div className="space-y-2">
          {lista.map((it, idx) => {
            const det = detalhamentos.find(d => d.id === it.detalhamento_id);
            const fase = fasesObra.find(f => f.id === det?.fase_obra_id);
            const total = (Number(it.quantidade) || 0) * (Number(it.valor_unitario) || 0);
            return (
              <div key={idx} className="rounded-md border border-slate-200 bg-slate-50/60 p-2 space-y-2">
                <div className="flex gap-1">
                  <SearchableSelect
                    skipTab
                    value={it.detalhamento_id || 'none'}
                    onValueChange={v => update(idx, { detalhamento_id: v === 'none' ? '' : v })}
                    options={[{ value: 'none', label: '—' }, ...detalhamentos.map(d => ({ value: d.id, label: d.nome }))]}
                    placeholder="Insumo"
                  />
                  <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={onNovoInsumo} title="Novo insumo">
                    <Plus className="w-4 h-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => remove(idx)} title="Remover insumo">
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Qtd</Label>
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      value={it.quantidade}
                      onChange={e => update(idx, { quantidade: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Vl. Unit.</Label>
                    <MoneyInput value={it.valor_unitario} onChange={v => update(idx, { valor_unitario: v })} />
                  </div>
                  <div>
                    <Label className="text-xs">Total</Label>
                    <div className="h-9 flex items-center px-2 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700">
                      {formatCurrency(total)}
                    </div>
                  </div>
                </div>
                {fase && <p className="text-[11px] text-slate-400">Etapa: {fase.codigo} - {fase.nome}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}