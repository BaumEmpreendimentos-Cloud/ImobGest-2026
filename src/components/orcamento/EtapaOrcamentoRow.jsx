import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';
import InsumoOrcamentoRow from './InsumoOrcamentoRow';
import SearchableSelect from './SearchableSelect';

const titleCase = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '';

export default function EtapaOrcamentoRow({
  etapa, insumos, valorPrevisto, valorGasto,
  detalhamentos, getGastoInsumo, onUpdate, onDelete, onAddInsumo, onUpdateInsumo, onDeleteInsumo,
  onCreateDetalhamento,
}) {
  const [expanded, setExpanded] = useState(false);
  const [percentual, setPercentual] = useState(etapa.percentual || 0);
  const [valorManual, setValorManual] = useState(etapa.valor_manual || 0);
  const [addingInsumo, setAddingInsumo] = useState(false);
  const [newInsumo, setNewInsumo] = useState({ detalhamento_id: '', quantidade: '', valor_unitario: 0 });
  const [creatingNew, setCreatingNew] = useState(false);
  const [newInsumoName, setNewInsumoName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setPercentual(etapa.percentual || 0);
    setValorManual(etapa.valor_manual || 0);
  }, [etapa.id]);

  const saldo = valorPrevisto - valorGasto;

  const savePercentual = () => {
    if (percentual !== (etapa.percentual || 0)) onUpdate(etapa.id, { percentual });
  };
  const saveValorManual = () => {
    if (valorManual !== (etapa.valor_manual || 0)) onUpdate(etapa.id, { valor_manual: valorManual });
  };

  const handleAddInsumo = () => {
    if (!newInsumo.detalhamento_id) return;
    const qtd = parseFloat(newInsumo.quantidade) || 0;
    const valor = parseFloat(newInsumo.valor_unitario) || 0;
    const det = detalhamentos.find(d => d.id === newInsumo.detalhamento_id);
    onAddInsumo(etapa.id, {
      detalhamento_id: newInsumo.detalhamento_id,
      detalhamento_nome: det?.nome || '',
      quantidade: qtd,
      valor_unitario: valor,
      valor_total: qtd * valor,
    });
    setNewInsumo({ detalhamento_id: '', quantidade: '', valor_unitario: 0 });
    setAddingInsumo(false);
  };

  const handleCreateNew = async () => {
    if (!newInsumoName.trim() || !onCreateDetalhamento) return;
    setCreating(true);
    try {
      const novo = await onCreateDetalhamento(etapa.fase_obra_id, etapa.fase_obra_nome, newInsumoName.trim());
      if (novo) {
        setNewInsumo(s => ({ ...s, detalhamento_id: novo.id }));
        setNewInsumoName('');
        setCreatingNew(false);
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  const selectedDet = detalhamentos.find(d => d.id === newInsumo.detalhamento_id);
  const previewPrevisto = (parseFloat(newInsumo.quantidade) || 0) * (parseFloat(newInsumo.valor_unitario) || 0);
  const previewGasto = selectedDet ? (getGastoInsumo?.({ detalhamento_id: selectedDet.id, detalhamento_nome: selectedDet.nome }) || 0) : 0;
  const previewSaldo = previewPrevisto - previewGasto;

  const insumoOptions = [...detalhamentos]
    .sort((a, b) => (a.nome || '').localeCompare((b.nome || '')))
    .map(d => ({ value: d.id, label: titleCase(d.nome) }));

  return (
    <div className="border-t border-slate-100">
      <div className="grid grid-cols-[2fr_160px_130px_130px_130px_90px] gap-2 px-4 py-2.5 items-center hover:bg-slate-50">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <span className="text-sm font-medium text-slate-700 truncate">{titleCase(etapa.fase_obra_nome)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Select value={etapa.tipo_valor} onValueChange={v => onUpdate(etapa.id, { tipo_valor: v })}>
            <SelectTrigger className="h-7 w-16 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="percentual">%</SelectItem>
              <SelectItem value="valor">R$</SelectItem>
            </SelectContent>
          </Select>
          {etapa.tipo_valor === 'percentual' ? (
            <Input
              type="number"
              step="any"
              value={percentual}
              onChange={e => setPercentual(parseFloat(e.target.value) || 0)}
              onBlur={savePercentual}
              className="h-7 w-16 text-xs text-right"
            />
          ) : (
            <MoneyInput
              value={valorManual}
              onChange={setValorManual}
              onBlur={saveValorManual}
              className="h-7 w-20 text-xs text-right"
            />
          )}
        </div>
        <span className="text-right text-sm text-slate-700 tabular-nums">{formatCurrency(valorPrevisto)}</span>
        <span className="text-right text-sm text-red-600 tabular-nums">{formatCurrency(valorGasto)}</span>
        <span className={`text-right text-sm font-medium tabular-nums rounded px-1 py-0.5 ${saldo >= 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
          {formatCurrency(saldo)}
        </span>
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => { setAddingInsumo(true); setExpanded(true); }} className="text-slate-400 hover:text-[#E07B39] p-1">
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onDelete(etapa.id)} className="text-slate-300 hover:text-red-500 p-1">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="bg-slate-50/50 px-4 pb-3 pt-1">
          {insumos.length > 0 && (
            <div className="grid grid-cols-[1fr_70px_100px_90px_90px_90px_32px] gap-2 py-1 text-[10px] uppercase text-slate-400">
              <span className="pl-6">Insumo</span>
              <span className="text-right">Qtd.</span>
              <span className="text-right">Valor Unit.</span>
              <span className="text-right">Previsto</span>
              <span className="text-right">Gasto</span>
              <span className="text-right">Saldo</span>
              <span></span>
            </div>
          )}
          {insumos.map(ins => (
            <InsumoOrcamentoRow key={ins.id} insumo={ins} valorGasto={getGastoInsumo?.(ins) || 0} onUpdate={onUpdateInsumo} onDelete={onDeleteInsumo} />
          ))}
          {addingInsumo && (
            <div className="grid grid-cols-[1fr_70px_100px_90px_90px_90px_32px] gap-2 py-1 items-center mt-1">
              <div className="min-w-0">
                {creatingNew ? (
                  <div className="flex items-center gap-1">
                    <Input
                      value={newInsumoName}
                      onChange={e => setNewInsumoName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleCreateNew()}
                      placeholder="Nome do novo insumo..."
                      className="h-7 text-xs"
                      disabled={creating}
                    />
                    <Button size="sm" onClick={handleCreateNew} disabled={creating || !newInsumoName.trim()} className="h-7 text-xs px-2">
                      {creating ? '...' : 'OK'}
                    </Button>
                    <button onClick={() => { setCreatingNew(false); setNewInsumoName(''); }} className="text-slate-300 hover:text-red-500 flex items-center justify-center">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <div className="flex-1 min-w-0">
                      <SearchableSelect
                        value={newInsumo.detalhamento_id}
                        onValueChange={v => setNewInsumo(s => ({ ...s, detalhamento_id: v }))}
                        options={insumoOptions}
                        placeholder="Selecione o insumo..."
                      />
                    </div>
                    {onCreateDetalhamento && (
                      <button onClick={() => setCreatingNew(true)} className="text-xs text-[#E07B39] hover:text-[#c96a2e] whitespace-nowrap px-1">
                        + Novo
                      </button>
                    )}
                  </div>
                )}
              </div>
              <Input
                type="number"
                step="any"
                value={newInsumo.quantidade}
                onChange={e => setNewInsumo(s => ({ ...s, quantidade: e.target.value }))}
                className="h-7 text-xs text-right"
                placeholder="0"
              />
              <MoneyInput
                value={newInsumo.valor_unitario}
                onChange={v => setNewInsumo(s => ({ ...s, valor_unitario: v }))}
                className="h-7 text-xs text-right"
              />
              <span className="text-right text-xs font-medium text-slate-700 tabular-nums">{formatCurrency(previewPrevisto)}</span>
              <span className="text-right text-xs text-red-600 tabular-nums">{formatCurrency(previewGasto)}</span>
              <span className={`text-right text-xs font-medium tabular-nums rounded px-1 ${previewSaldo >= 0 ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700'}`}>
                {formatCurrency(previewSaldo)}
              </span>
              <div className="flex items-center gap-1">
                <Button size="sm" onClick={handleAddInsumo} className="h-7 text-xs px-2">OK</Button>
                <button onClick={() => setAddingInsumo(false)} className="text-slate-300 hover:text-red-500 flex items-center justify-center">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          {insumos.length === 0 && !addingInsumo && (
            <p className="text-xs text-slate-400 py-2 pl-6">Nenhum insumo adicionado. Clique no + acima.</p>
          )}
        </div>
      )}
    </div>
  );
}