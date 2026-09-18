import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Calculator, Building2 } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';
import { getEmpresaId } from '@/lib/empresaContext';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import EtapaOrcamentoRow from '@/components/orcamento/EtapaOrcamentoRow';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import ResumoOrcamento from '@/components/orcamento/ResumoOrcamento';

const titleCase = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '';

export default function OrcamentoProjeto() {
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [empreendimentoId, setEmpreendimentoId] = useState('');
  const [fasesObra, setFasesObra] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [orcamentoEtapas, setOrcamentoEtapas] = useState([]);
  const [orcamentoInsumos, setOrcamentoInsumos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFaseId, setSelectedFaseId] = useState('');
  const [addingEtapa, setAddingEtapa] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      try {
        const [emps, fases, dets] = await Promise.all([
          base44.entities.Empreendimento.list('-created_date', 200),
          base44.entities.FaseObra.list('codigo', 200),
          base44.entities.DetalhamentoFase.list('-created_date', 1000),
        ]);
        setEmpreendimentos(emps);
        setFasesObra(filterFasesByEmpresa(fases));
        setDetalhamentos(dets);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (!empreendimentoId) { setOrcamentoEtapas([]); setOrcamentoInsumos([]); setLancamentos([]); setItensNota([]); return; }
    let cancelled = false;
    const load = async () => {
      try {
        const [etapas, insumos, lans, itens] = await Promise.all([
          base44.entities.OrcamentoEtapa.filter({ empreendimento_id: empreendimentoId }, 'ordem', 200),
          base44.entities.OrcamentoInsumo.filter({ empreendimento_id: empreendimentoId }, '-created_date', 1000),
          base44.entities.LancamentoFinanceiro.filter({ empreendimento_id: empreendimentoId }, '-created_date', 5000),
          base44.entities.ItemNota.filter({ empreendimento_id: empreendimentoId }, '-created_date', 5000),
        ]);
        if (cancelled) return;
        setOrcamentoEtapas(etapas);
        setOrcamentoInsumos(insumos);
        setLancamentos(lans);
        setItensNota(itens);
      } catch (e) { console.error(e); }
    };
    load();
    const unsubLanc = base44.entities.LancamentoFinanceiro.subscribe(() => load());
    const unsubItem = base44.entities.ItemNota.subscribe(() => load());
    return () => { cancelled = true; unsubLanc(); unsubItem(); };
  }, [empreendimentoId]);

  const empreendimento = empreendimentos.find(e => e.id === empreendimentoId);
  const orcamentoTotalObra = empreendimento?.orcamento_total_obra || 0;

  const gastoData = useMemo(() => {
    const faseById = {};
    const faseByName = {};
    const insumoById = {};
    const insumoByName = {};
    let totalPago = 0;
    let totalPendente = 0;
    const itensByLanc = {};
    itensNota.forEach(item => {
      if (!itensByLanc[item.lancamento_id]) itensByLanc[item.lancamento_id] = [];
      itensByLanc[item.lancamento_id].push(item);
    });
    const addVal = (map, key, v) => { if (key) map[key] = (map[key] || 0) + v; };
    lancamentos.forEach(l => {
      const cat = (l.categoria || '').toLowerCase();
      // VENDAS é despesa de pós-obra: não compõe o orçamento de construção
      if (cat === 'vendas') return;
      // Receitas de transferência abatem o gasto do projeto de origem; demais receitas são ignoradas
      const isTransferReceita = l.tipo === 'receita' && cat === 'transferencia';
      if (l.tipo === 'receita' && !isTransferReceita) return;
      const sign = isTransferReceita ? -1 : 1;
      const itens = itensByLanc[l.id];
      const isPaid = !!l.data_pagamento;
      if (itens && itens.length > 0) {
        itens.forEach(item => {
          const v = (item.valor_total || 0) * sign;
          addVal(faseById, item.fase_obra_id, v);
          addVal(faseByName, (item.fase_obra_nome || '').toLowerCase().trim(), v);
          addVal(insumoById, item.detalhamento_id, v);
          addVal(insumoByName, (item.detalhamento_nome || '').toLowerCase().trim(), v);
          if (isPaid) totalPago += v; else totalPendente += v;
        });
      } else {
        const v = (l.valor || 0) * sign;
        addVal(faseById, l.fase_obra_id, v);
        addVal(faseByName, (l.fase_obra_nome || '').toLowerCase().trim(), v);
        addVal(insumoById, l.detalhamento_id, v);
        addVal(insumoByName, (l.detalhamento_nome || '').toLowerCase().trim(), v);
        if (isPaid) totalPago += v; else totalPendente += v;
      }
    });
    return { faseById, faseByName, insumoById, insumoByName, totalPago, totalPendente };
  }, [lancamentos, itensNota]);

  const getGastoEtapa = (etapa) => {
    if (etapa.fase_obra_id && gastoData.faseById[etapa.fase_obra_id]) return gastoData.faseById[etapa.fase_obra_id];
    const key = (etapa.fase_obra_nome || '').toLowerCase().trim();
    return gastoData.faseByName[key] || 0;
  };

  const getGastoInsumo = (insumo) => {
    if (insumo.detalhamento_id && gastoData.insumoById[insumo.detalhamento_id]) return gastoData.insumoById[insumo.detalhamento_id];
    const key = (insumo.detalhamento_nome || '').toLowerCase().trim();
    return gastoData.insumoByName[key] || 0;
  };

  const insumosPorEtapa = useMemo(() => {
    const map = {};
    orcamentoInsumos.forEach(i => {
      if (!map[i.orcamento_etapa_id]) map[i.orcamento_etapa_id] = [];
      map[i.orcamento_etapa_id].push(i);
    });
    return map;
  }, [orcamentoInsumos]);

  const getValorPrevisto = (etapa) => {
    const insumos = insumosPorEtapa[etapa.id] || [];
    const gasto = getGastoEtapa(etapa) || 0;
    // Previsto = gasto já realizado + saldo a pagar de cada insumo (valor_total - gasto do insumo)
    const saldoInsumos = (insumos || []).reduce((s, i) => {
      if (!i) return s;
      const gastoInsumo = getGastoInsumo(i) || 0;
      return s + Math.max(0, (i.valor_total || 0) - gastoInsumo);
    }, 0);
    return gasto + saldoInsumos;
  };

  const addEtapa = async () => {
    if (!selectedFaseId || !empreendimentoId) return;
    const fase = fasesObra.find(f => f.id === selectedFaseId);
    if (!fase) return;
    if (orcamentoEtapas.some(e => e.fase_obra_id === selectedFaseId)) return;
    setAddingEtapa(true);
    try {
      const nova = await base44.entities.OrcamentoEtapa.create({
        empresa_id: getEmpresaId(),
        empreendimento_id: empreendimentoId,
        fase_obra_id: fase.id,
        fase_obra_nome: fase.nome,
        fase_obra_codigo: fase.codigo,
        categoria: fase.categoria || '',
        tipo_valor: 'valor',
        ordem: orcamentoEtapas.length,
      });
      setOrcamentoEtapas(prev => [...prev, nova]);
      setSelectedFaseId('');
    } catch (err) {
      console.error('Erro ao incluir etapa:', err);
      toast({
        title: 'Erro ao incluir etapa',
        description: err?.message || 'Não foi possível adicionar a etapa ao orçamento.',
        variant: 'destructive',
      });
    }
    setAddingEtapa(false);
  };

  const updateEtapa = async (id, data) => {
    await base44.entities.OrcamentoEtapa.update(id, data);
    setOrcamentoEtapas(prev => prev.map(e => e.id === id ? { ...e, ...data } : e));
  };

  const removeEtapa = async (id) => {
    const insumos = insumosPorEtapa[id] || [];
    if (insumos.length > 0) await base44.entities.OrcamentoInsumo.deleteMany({ orcamento_etapa_id: id });
    await base44.entities.OrcamentoEtapa.delete(id);
    setOrcamentoEtapas(prev => prev.filter(e => e.id !== id));
    setOrcamentoInsumos(prev => prev.filter(i => i.orcamento_etapa_id !== id));
  };

  const addInsumo = async (etapaId, data) => {
    const etapa = orcamentoEtapas.find(e => e.id === etapaId);
    if (!etapa) return;
    const novo = await base44.entities.OrcamentoInsumo.create({
      empresa_id: getEmpresaId(),
      empreendimento_id: empreendimentoId,
      orcamento_etapa_id: etapaId,
      detalhamento_id: data.detalhamento_id,
      detalhamento_nome: data.detalhamento_nome,
      fase_obra_id: etapa.fase_obra_id,
      fase_obra_nome: etapa.fase_obra_nome,
      quantidade: data.quantidade,
      valor_unitario: data.valor_unitario,
      valor_total: data.valor_total,
    });
    setOrcamentoInsumos(prev => [...prev, novo]);
  };

  const updateInsumo = async (id, data) => {
    const insumo = orcamentoInsumos.find(i => i.id === id);
    if (!insumo) return;
    const updated = {
      ...insumo,
      ...data,
      valor_total: ((data.quantidade ?? insumo.quantidade) || 0) * ((data.valor_unitario ?? insumo.valor_unitario) || 0),
    };
    await base44.entities.OrcamentoInsumo.update(id, {
      quantidade: updated.quantidade,
      valor_unitario: updated.valor_unitario,
      valor_total: updated.valor_total,
    });
    setOrcamentoInsumos(prev => prev.map(i => i.id === id ? updated : i));
  };

  const createDetalhamento = async (faseObraId, faseObraNome, nome) => {
    const novo = await base44.entities.DetalhamentoFase.create({
      empresa_id: getEmpresaId(),
      fase_obra_id: faseObraId,
      fase_obra_nome: faseObraNome,
      nome,
      ativo: true,
    });
    setDetalhamentos(prev => [...prev, novo]);
    return novo;
  };

  const removeInsumo = async (id) => {
    await base44.entities.OrcamentoInsumo.delete(id);
    setOrcamentoInsumos(prev => prev.filter(i => i.id !== id));
  };

  const totalPrevisto = orcamentoEtapas.reduce((s, e) => s + getValorPrevisto(e), 0);
  const totalGasto = orcamentoEtapas.reduce((s, e) => s + getGastoEtapa(e), 0);
  const totalSaldo = orcamentoEtapas.reduce((s, e) => {
    const saldoEtapa = getValorPrevisto(e) - getGastoEtapa(e);
    return s + Math.max(0, saldoEtapa);
  }, 0);
  const totalPago = gastoData.totalPago;
  const totalPendente = gastoData.totalPendente;
  const saldoProjeto = orcamentoTotalObra - totalPago - totalSaldo - totalPendente;

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
          <Calculator className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Orçamento de Projeto</h1>
          <p className="text-slate-500 text-sm">Planejamento e controle de custos por etapa</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-slate-500 mb-1">Projeto</Label>
            <Select value={empreendimentoId} onValueChange={setEmpreendimentoId}>
              <SelectTrigger><SelectValue placeholder="Selecione um projeto..." /></SelectTrigger>
              <SelectContent>
                {[...empreendimentos]
                  .sort((a, b) => (a.nome || '').localeCompare((b.nome || '')))
                  .map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-slate-500 mb-1">Orçamento Total da Obra (DRE)</Label>
            <div className="h-9 flex items-center px-3 rounded-md border border-slate-200 bg-slate-50 text-sm font-medium text-[#1B3A5C]">
              {formatCurrency(orcamentoTotalObra)}
            </div>
          </div>
        </div>
      </div>

      {!empreendimentoId ? (
        <div className="text-center py-20 text-slate-400">
          <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Selecione um projeto para iniciar o orçamento.</p>
        </div>
      ) : (
        <>
          <ResumoOrcamento
            totalPrevisto={orcamentoTotalObra}
            totalPago={totalPago}
            saldoOrcado={totalSaldo}
            totalPendente={totalPendente}
            saldoProjeto={saldoProjeto}
          />
          <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Plus className="w-4 h-4 text-[#E07B39]" />
              <h2 className="text-sm font-semibold text-slate-700">Incluir Etapa no Orçamento</h2>
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Label className="text-xs text-slate-500 mb-1">Etapa da Obra</Label>
                <SearchableSelect
                   value={selectedFaseId}
                   onValueChange={setSelectedFaseId}
                   options={[...fasesObra]
                     .filter(f => !orcamentoEtapas.some(e => e.fase_obra_id === f.id))
                     .sort((a, b) => (a.nome || '').localeCompare((b.nome || '')))
                     .map(f => ({ value: f.id, label: titleCase(f.nome) }))}
                   placeholder="Selecione uma etapa..."
                 />
              </div>
              <Button onClick={addEtapa} disabled={!selectedFaseId || addingEtapa}>
                <Plus className="w-4 h-4" /> Incluir
              </Button>
            </div>
          </div>

          {orcamentoEtapas.length > 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <div className="min-w-[850px]">
                  <div className="grid grid-cols-[3fr_140px_140px_140px_80px] gap-2 px-4 py-2 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                    <span>Etapa</span>
                    <span className="text-right">Previsto</span>
                    <span className="text-right">Gasto</span>
                    <span className="text-right">Saldo</span>
                    <span></span>
                  </div>
                  {orcamentoEtapas.map(etapa => (
                    <EtapaOrcamentoRow
                      key={etapa.id}
                      etapa={etapa}
                      insumos={insumosPorEtapa[etapa.id] || []}
                      valorPrevisto={getValorPrevisto(etapa)}
                      valorGasto={getGastoEtapa(etapa)}
                      detalhamentos={detalhamentos.filter(d => d.fase_obra_id === etapa.fase_obra_id)}
                      getGastoInsumo={getGastoInsumo}
                      onUpdate={updateEtapa}
                      onDelete={removeEtapa}
                      onAddInsumo={addInsumo}
                      onCreateDetalhamento={createDetalhamento}
                      onUpdateInsumo={updateInsumo}
                      onDeleteInsumo={removeInsumo}
                    />
                  ))}
                  <div className="grid grid-cols-[3fr_140px_140px_140px_80px] gap-2 px-4 py-2.5 bg-slate-50 font-medium border-t">
                    <span className="text-sm text-slate-700">Total</span>
                    <span className="text-right text-sm text-[#1B3A5C] tabular-nums">{formatCurrency(totalPrevisto)}</span>
                    <span className="text-right text-sm text-red-600 tabular-nums">{formatCurrency(totalGasto)}</span>
                    <span className={`text-right text-sm font-medium tabular-nums rounded px-1 py-0.5 ${totalSaldo >= 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                      {formatCurrency(totalSaldo)}
                    </span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">
              <Calculator className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nenhuma etapa adicionada ao orçamento.</p>
              <p className="text-xs mt-1">Use o seletor acima para incluir etapas.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}