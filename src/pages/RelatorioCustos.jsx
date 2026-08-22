import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { BarChart3, Package } from 'lucide-react';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import { titleCase } from '@/lib/format';
import CascataCustosProjeto from '@/components/relatorios/CascataCustosProjeto';
import EtapasPieChart from '@/components/relatorios/EtapasPieChart';
import EvolucaoPrecoInsumoDialog from '@/components/relatorios/EvolucaoPrecoInsumoDialog';

const cleanFaseName = (nome) => {
  if (!nome) return '';
  const limpo = String(nome).replace(/^\d+\s*-\s*/, '').trim();
  return limpo || '';
};

export default function RelatorioCustos() {
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [empreendimentoId, setEmpreendimentoId] = useState('');
  const [lancamentos, setLancamentos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProj, setLoadingProj] = useState(false);
  const [insumoDialog, setInsumoDialog] = useState({ open: false, insumo: null });

  useEffect(() => {
    Promise.all([
      base44.entities.Empreendimento.list('-created_date', 200),
      base44.entities.FaseObra.list('-created_date', 500),
    ])
      .then(([emps, fases]) => {
        setEmpreendimentos([...emps].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
        setFasesObra(filterFasesByEmpresa(fases));
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!empreendimentoId) return;
    setLoadingProj(true);
    Promise.all([
      base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
      base44.entities.ItemNota.list('-created_date', 5000),
    ])
      .then(([lans, itens]) => {
        setLancamentos(lans.filter(l => l.empreendimento_id === empreendimentoId));
        setItensNota(itens.filter(i => i.empreendimento_id === empreendimentoId));
      })
      .catch((e) => console.error(e))
      .finally(() => setLoadingProj(false));
  }, [empreendimentoId]);

  const faseToCategoria = {};
  fasesObra.forEach(f => { if (f.id) faseToCategoria[f.id] = f.categoria || '(sem categoria)'; });

  const lancamentosComNota = new Set(itensNota.map(i => i.lancamento_id).filter(Boolean));
  const itensRows = itensNota.map(i => ({
    id: i.id,
    detalhamento_id: i.detalhamento_id || '',
    detalhamento: i.detalhamento_nome || '',
    insumo: cleanFaseName(i.fase_obra_nome) || '—',
    categoria: titleCase(faseToCategoria[i.fase_obra_id] || '(sem categoria)'),
    valor: i.valor_total || 0,
    quantidade: i.quantidade || 0,
  }));
  const lansRows = lancamentos
    .filter(l => l.tipo === 'despesa' && !lancamentosComNota.has(l.id))
    .map(l => ({
      id: l.id,
      detalhamento_id: l.detalhamento_id || '',
      detalhamento: l.detalhamento_nome || '',
      insumo: cleanFaseName(l.fase_obra_nome) || '—',
      categoria: titleCase(faseToCategoria[l.fase_obra_id] || '(sem categoria)'),
      valor: l.valor || 0,
      quantidade: l.quantidade || 0,
    }));

  const rows = [...itensRows, ...lansRows];
  const total = rows.reduce((s, r) => s + r.valor, 0);

  // Cascata: Categoria > Etapa > Insumo
  const cascataData = (() => {
    const porCategoria = {};
    rows.forEach(r => {
      const categoria = r.categoria || '(sem categoria)';
      const etapa = r.insumo || '(sem etapa)';
      const insumoKey = r.detalhamento_id || r.detalhamento || '(sem insumo)';
      const insumoLabel = r.detalhamento || '(sem insumo)';
      if (!porCategoria[categoria]) porCategoria[categoria] = { key: categoria, label: categoria, valor: 0, etapas: {} };
      porCategoria[categoria].valor += r.valor;
      if (!porCategoria[categoria].etapas[etapa]) porCategoria[categoria].etapas[etapa] = { key: etapa, label: etapa, valor: 0, insumos: {} };
      porCategoria[categoria].etapas[etapa].valor += r.valor;
      if (!porCategoria[categoria].etapas[etapa].insumos[insumoKey])
        porCategoria[categoria].etapas[etapa].insumos[insumoKey] = { key: insumoKey, label: insumoLabel, valor: 0, detalhamento_id: r.detalhamento_id, quantidade: 0 };
      porCategoria[categoria].etapas[etapa].insumos[insumoKey].valor += r.valor;
      porCategoria[categoria].etapas[etapa].insumos[insumoKey].quantidade += (r.quantidade || 0);
    });
    return Object.values(porCategoria).map(cat => ({
      ...cat,
      etapas: Object.values(cat.etapas).map(et => ({
        ...et,
        insumos: Object.values(et.insumos).sort((a, b) => b.valor - a.valor),
      })).sort((a, b) => b.valor - a.valor),
    })).sort((a, b) => b.valor - a.valor);
  })();

  // Dados para o gráfico de etapas
  const etapasChart = (() => {
    const porEtapa = {};
    rows.forEach(r => {
      const etapa = r.insumo || '(sem etapa)';
      porEtapa[etapa] = (porEtapa[etapa] || 0) + r.valor;
    });
    return Object.entries(porEtapa).map(([label, valor]) => ({ label, valor })).sort((a, b) => b.valor - a.valor);
  })();

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Relatório de Custos</h1>
          <p className="text-slate-500 text-sm">Custos por projeto, categoria, etapa e insumo</p>
        </div>
      </div>

      {/* Seletor de projeto */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <Label className="text-xs text-slate-500 mb-1.5 block">Projeto</Label>
        <Select value={empreendimentoId} onValueChange={setEmpreendimentoId}>
          <SelectTrigger><SelectValue placeholder="Selecione um projeto..." /></SelectTrigger>
          <SelectContent>
            {empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {!empreendimentoId ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Selecione um projeto para visualizar os custos.</p>
        </div>
      ) : loadingProj ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>
      ) : total === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum custo encontrado para este projeto.</p>
        </div>
      ) : (
        <>
          <EtapasPieChart data={etapasChart} total={total} />
          <CascataCustosProjeto
            data={cascataData}
            total={total}
            onInsumoClick={(ins) => setInsumoDialog({ open: true, insumo: ins })}
            emptyMessage="Nenhum custo encontrado para este projeto."
          />
        </>
      )}

      <EvolucaoPrecoInsumoDialog
        open={insumoDialog.open}
        onOpenChange={(o) => setInsumoDialog(s => ({ ...s, open: o }))}
        insumo={insumoDialog.insumo}
      />
    </div>
  );
}