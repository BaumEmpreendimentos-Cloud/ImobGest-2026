import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import MoneyInput from '@/components/ui/money-input';
import SearchableSelect from '@/components/orcamento/SearchableSelect';

export default function InsumoLancamentoRow({
  detalhamentoValue,
  detalhamentoOptions,
  onDetalhamentoChange,
  insumoId,
  insumoNextFocusId,
  etapaSelect,
  etapaNome,
  onNovaFase,
  onNovoInsumo,
  quantidade,
  onQuantidadeChange,
  quantidadeId,
  valorUnitario,
  onValorUnitarioChange,
  disabled,
  onRemove,
}) {
  const total = (Number(quantidade) || 0) * (Number(valorUnitario) || 0);

  return (
    <div className="grid grid-cols-2 gap-2 items-end md:grid-cols-[minmax(0,1.7fr)_minmax(0,1.5fr)_76px_112px_112px_auto]">
      <div className="col-span-2 min-w-0 md:col-span-1">
        <Label className="text-xs">Insumo</Label>
        <div className="flex gap-1">
          <div className="min-w-0 flex-1">
            <SearchableSelect
              id={insumoId}
              nextFocusId={insumoNextFocusId}
              value={detalhamentoValue}
              onValueChange={onDetalhamentoChange}
              options={detalhamentoOptions}
              placeholder="Selecionar..."
            />
          </div>
          {onNovoInsumo && (
            <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={onNovoInsumo} title="Novo insumo">
              <Plus className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="col-span-2 min-w-0 md:col-span-1">
        <Label className="text-xs">Etapa da Obra</Label>
        {etapaSelect ? (
          <div className="flex gap-1">
            <div className="min-w-0 flex-1">{etapaSelect}</div>
            {onNovaFase && (
              <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={onNovaFase} title="Nova etapa da obra">
                <Plus className="w-4 h-4" />
              </Button>
            )}
          </div>
        ) : (
          <div className="h-9 flex items-center px-2 rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-600 truncate" title={etapaNome || ''}>
            {etapaNome || '—'}
          </div>
        )}
      </div>

      <div>
        <Label className="text-xs">Qtd</Label>
        <Input
          id={quantidadeId}
          type="number"
          min="0"
          step="any"
          value={quantidade}
          disabled={disabled}
          onChange={e => onQuantidadeChange(e.target.value)}
        />
      </div>

      <div>
        <Label className="text-xs">Vl. Unit.</Label>
        <MoneyInput value={valorUnitario} disabled={disabled} onChange={onValorUnitarioChange} />
      </div>

      <div>
        <Label className="text-xs">Total</Label>
        <div className="h-9 flex items-center px-2 rounded-md border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700">
          {formatCurrency(total)}
        </div>
      </div>

      <div className="flex justify-end">
        {onRemove && (
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0" onClick={onRemove} title="Remover insumo">
            <Trash2 className="w-4 h-4 text-red-400" />
          </Button>
        )}
      </div>
    </div>
  );
}