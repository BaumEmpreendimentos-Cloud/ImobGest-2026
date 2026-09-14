import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Building2, TrendingDown, TrendingUp, Wallet, Receipt, Eye, EyeOff } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import MonthPicker from '@/components/fluxoCaixa/MonthPicker';
import KpiCard from '@/components/dashboard/KpiCard';
import ResumoFinanceiroChart from '@/components/dashboard/ResumoFinanceiroChart';
import ProjectDreKpis from '@/components/dashboard/ProjectDreKpis';
import DREConsolidado from '@/components/relatorios/DREConsolidado';

const now = new Date();
const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [capitalReal, setCapitalReal] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [itensNota, setItensNota] = useState([]);

  const [empreendimentoSel, setEmpreendimentoSel] = useState('all');
  const [mesSelecionado, setMesSelecionado] = useState(currentMonthKey);
  const [ocultarValores, setOcultarValores] = useState(false);

  const loadData = async (silent) => {
    if (!silent) setLoading(true);
    try {
      const [emps, lans, pars, caps, conts, unids, fors, fases, detalhs, itens] = await Promise.all([
        base44.entities.Empreendimento.list('-created_date', 50),
        base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
        base44.entities.Parcela.list('-created_date', 3000),
        base44.entities.CapitalReal.list('-data_referencia', 50),
        base44.entities.Contrato.list('-created_date', 500),
        base44.entities.Unidade.list('-created_date', 3000),
        base44.entities.Fornecedor.list('-created_date', 500),
        base44.entities.FaseObra.list('-created_date', 500),
        base44.entities.DetalhamentoFase.list('-created_date', 2000),
        base44.entities.ItemNota.list('-created_date', 5000),
      ]);
      setEmpreendimentos(emps);
      setLancamentos(lans);
      setParcelas(pars);
      setCapitalReal(caps);
      setContratos(conts);
      setUnidades(unids);
      setFornecedores(fors);
      setFasesObra(fases);
      setDetalhamentos(detalhs);
      setItensNota(itens);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);
  usePullToRefresh(() => loadData(true));

  const lancFiltrados = useMemo(
    () => (empreendimentoSel === 'all' ? lancamentos : lancamentos.filter((l) => l.empreendimento_id === empreendimentoSel)),
    [lancamentos, empreendimentoSel]
  );
  const parcFiltradas = useMemo(
    () => (empreendimentoSel === 'all' ? parcelas : parcelas.filter((p) => p.empreendimento_id === empreendimentoSel)),
    [parcelas, empreendimentoSel]
  );

  const somaMes = (lista, tipo, key) => {
    const [y, m] = key.split('-').map(Number);
    return lista
      .filter((l) => l.tipo === tipo && l.status === 'pago' && l.data_pagamento)
      .filter((l) => {
        const d = new Date(l.data_pagamento.length === 10 ? l.data_pagamento + 'T00:00:00' : l.data_pagamento);
        return d.getMonth() + 1 === m && d.getFullYear() === y;
      })
      .reduce((s, l) => s + (l.valor || 0), 0);
  };

  const mesAnteriorKey = useMemo(() => {
    const [y, m] = mesSelecionado.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [mesSelecionado]);

  const projetosAtivos = empreendimentos.filter((e) => e.status === 'em_obra').length;
  const custoMes = somaMes(lancFiltrados, 'despesa', mesSelecionado);
  const custoAnt = somaMes(lancFiltrados, 'despesa', mesAnteriorKey);
  const trendCusto = custoAnt > 0 ? ((custoMes - custoAnt) / custoAnt) * 100 : null;
  const faturadoMes = somaMes(lancFiltrados, 'receita', mesSelecionado);
  const faturadoAnt = somaMes(lancFiltrados, 'receita', mesAnteriorKey);
  const trendFaturado = faturadoAnt > 0 ? ((faturadoMes - faturadoAnt) / faturadoAnt) * 100 : null;

  const saldoCaixa = useMemo(() => {
    if (capitalReal.length === 0) return null;
    const maisRecente = capitalReal[0];
    return (maisRecente.saldo_conta || 0) + (maisRecente.saldo_renda_fixa || 0) + (maisRecente.saldo_renda_variavel || 0);
  }, [capitalReal]);

  const aReceber = useMemo(() => {
    const [y, m] = mesSelecionado.split('-').map(Number);
    return parcFiltradas
      .filter((p) => p.status === 'pendente' && p.data_vencimento)
      .filter((p) => {
        const d = new Date(p.data_vencimento.length === 10 ? p.data_vencimento + 'T00:00:00' : p.data_vencimento);
        return d.getMonth() + 1 === m && d.getFullYear() === y;
      })
      .reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);
  }, [parcFiltradas, mesSelecionado]);

  const aReceberAnt = useMemo(() => {
    const [y, m] = mesAnteriorKey.split('-').map(Number);
    return parcFiltradas
      .filter((p) => p.status === 'pendente' && p.data_vencimento)
      .filter((p) => {
        const d = new Date(p.data_vencimento.length === 10 ? p.data_vencimento + 'T00:00:00' : p.data_vencimento);
        return d.getMonth() + 1 === m && d.getFullYear() === y;
      })
      .reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);
  }, [parcFiltradas, mesAnteriorKey]);
  const trendAReceber = aReceberAnt > 0 ? ((aReceber - aReceberAnt) / aReceberAnt) * 100 : null;

  const kpisGeral = [
    { label: 'Projetos ativos', value: projetosAtivos, sub: 'Em obra agora', icon: Building2, iconColor: 'text-blue-600', iconBg: 'bg-blue-50' },
    { label: 'Custo total', value: formatCurrency(custoMes), sub: 'Despesas pagas no mês', icon: TrendingDown, iconColor: 'text-orange-600', iconBg: 'bg-orange-50', trend: trendCusto },
    { label: 'Total faturado', value: formatCurrency(faturadoMes), sub: 'Receitas pagas no mês', icon: TrendingUp, iconColor: 'text-green-600', iconBg: 'bg-green-50', trend: trendFaturado },
    { label: 'Saldo em caixa', value: saldoCaixa != null ? formatCurrency(saldoCaixa) : '—', sub: 'Capital mais recente', icon: Wallet, iconColor: 'text-indigo-600', iconBg: 'bg-indigo-50' },
    { label: 'A receber', value: formatCurrency(aReceber), sub: 'Parcelas a vencer no mês', icon: Receipt, iconColor: 'text-amber-600', iconBg: 'bg-amber-50', trend: trendAReceber },
  ];

  const empSelecionado = empreendimentoSel !== 'all' ? empreendimentos.find(e => e.id === empreendimentoSel) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Visão geral</p>
          <h1 className="text-2xl font-bold text-slate-800 mt-0.5">Relatórios / DRE</h1>
          <p className="text-slate-500 text-sm mt-1">
            {empreendimentoSel === 'all' ? 'Demonstrativo consolidado de todos os projetos' : `Análise do projeto: ${empSelecionado?.nome || ''}`}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <select
            value={empreendimentoSel}
            onChange={(e) => setEmpreendimentoSel(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm text-slate-600 focus:outline-none focus:ring-1 focus:ring-ring max-w-[220px]"
          >
            <option value="all">Todos os projetos</option>
            {empreendimentos.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.nome}</option>
            ))}
          </select>
          {empreendimentoSel === 'all' && (
            <div className="w-[160px]">
              <MonthPicker value={mesSelecionado} onChange={setMesSelecionado} />
            </div>
          )}
          <button
            type="button"
            onClick={() => setOcultarValores((v) => !v)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-input bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            title={ocultarValores ? 'Mostrar valores' : 'Ocultar valores'}
            aria-label={ocultarValores ? 'Mostrar valores' : 'Ocultar valores'}
          >
            {ocultarValores ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* KPIs: mensais (todos) ou DRE do projeto (selecionado) */}
      {empreendimentoSel === 'all' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            {kpisGeral.map((kpi) => (
              <KpiCard key={kpi.label} {...kpi} hidden={ocultarValores} />
            ))}
          </div>

          {/* Gráfico de fluxo de caixa */}
          <div className="mb-6">
            <ResumoFinanceiroChart
              lancamentos={lancamentos}
              mesSelecionado={mesSelecionado}
              empreendimentoId={null}
              hidden={ocultarValores}
            />
          </div>
        </>
      ) : (
        <div className="mb-6">
          <ProjectDreKpis
            empreendimento={empSelecionado}
            lancamentos={lancamentos}
            contratos={contratos}
            parcelas={parcelas}
            unidades={unidades}
            fasesObra={fasesObra}
            ocultar={ocultarValores}
          />
        </div>
      )}

      {/* DRE Consolidado por Projeto */}
      <div>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-700 text-base">DRE Consolidado por Projeto</h2>
          <p className="text-slate-500 text-sm mt-1">Clique em um projeto para ver o demonstrativo completo de resultados</p>
        </div>
        <DREConsolidado
          empreendimentos={empreendimentoSel === 'all' ? empreendimentos : empreendimentos.filter(e => e.id === empreendimentoSel)}
          lancamentos={lancamentos}
          contratos={contratos}
          parcelas={parcelas}
          unidades={unidades}
          itensNota={itensNota}
          fornecedores={fornecedores}
          fasesObra={fasesObra}
          detalhamentos={detalhamentos}
        />
      </div>
    </div>
  );
}