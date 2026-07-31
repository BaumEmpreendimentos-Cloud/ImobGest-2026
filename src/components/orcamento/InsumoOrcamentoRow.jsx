import React, { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';

const titleCase = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '';

export default function InsumoOrcamentoRow({ insumo, valorGasto = 0, onUpdate, onDelete }) {
  const [qtd, setQtd] = useState(insumo.quantidade || 0);
  const [valor, setValor] = useState(insumo.valor_unitario || 0);

  useEffect(() => {
    setQtd(insumo.quantidade || 0);
    setValor(insumo.valor_unitario || 0);
  }, [insumo.id]);

  const valorTotal = (qtd || 0) * (valor || 0);
  const saldo = valorTotal - (valorGasto || 0);

  const save = () => {
    if (qtd !== (insumo.quantidade || 0) || valor !== (insumo.valor_unitario || 0)) {
      onUpdate(insumo.id, { quantidade: qtd, valor_unitario: valor });
    }
  };

  return (
    <div className="grid grid-cols-[1fr_70px_100px_90px_90px_90px_32px] gap-2 py-1 items-center">
      <span className="text-xs text-slate-600 truncate pl-6">↳ {titleCase(insumo.detalhamento_nome)}</span>
      <input
        type="number"
        step="any"
        value={qtd}
        onChange={e => setQtd(parseFloat(e.target.value) || 0)}
        onBlur={save}
        className="h-7 w-full text-xs text-right border border-slate-200 rounded px-1"
      />
      <MoneyInput
        value={valor}
        onChange={setValor}
        onBlur={save}
        className="h-7 text-xs text-right"
      />
      <span className="text-right text-xs font-medium text-slate-700 tabular-nums">{formatCurrency(valorTotal)}</span>
      <span className="text-right text-xs text-red-600 tabular-nums">{formatCurrency(valorGasto || 0)}</span>
      <span className={`text-right text-xs font-medium tabular-nums rounded px-1 ${saldo >= 0 ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700'}`}>
        {formatCurrency(saldo)}
      </span>
      <button onClick={() => onDelete(insumo.id)} className="text-slate-300 hover:text-red-500 flex items-center justify-center">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}