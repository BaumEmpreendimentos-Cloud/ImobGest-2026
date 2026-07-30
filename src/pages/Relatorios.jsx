import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, TrendingDown, Wallet, Building2 } from 'lucide-react';
import { formatCurrency, statusLabels } from '@/lib/format';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import DREConsolidado from '@/components/relatorios/DREConsolidado';
import PrintButton from '@/components/PrintButton';

export default function Relatorios() {
  const contentRef = useRef(null);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [emps, lans, pars, conts, itens, unids, fors, fases, detalhs] = await Promise.all([
          base44.entities.Empreendimento.list('-created_date', 200),
          base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
          base44.entities.Parcela.list('-created_date', 3000),
          base44.entities.Contrato.list('-created_date', 500),
          base44.entities.ItemNota.list('-created_date', 5000),
          base44.entities.Unidade.list('-created_date', 3000),
          base44.entities.Fornecedor.list('-created_date', 500),
          base44.entities.FaseObra.list('-created_date', 500),
          base44.entities.DetalhamentoFase.list('-created_date', 2000),
        ]);
        setEmpreendimentos(emps);
        setLancamentos(lans);
        setParcelas(pars);
        setContratos(conts);
        setItensNota(itens);
        setUnidades(unids);
        setFornecedores(fors);
        setFasesObra(fases);
        setDetalhamentos(detalhs);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    loadData();
  }, []);

  const empName = (eid) => empreendimentos.find(e => e.id === eid)?.nome || 'Sem vínculo';

  const filteredLans = lancamentos.filter(l => selectedEmp === 'all' || l.empreendimento_id === selectedEmp);
  const filteredPars = parcelas.filter(p => selectedEmp === 'all' || p.empreendimento_id === selectedEmp);
  const filteredConts = contratos.filter(c => selectedEmp === 'all' || c.empreendimento_id === selectedEmp);

  const receitas = filteredLans.filter(l => l.tipo === 'receita').reduce((s, l) => s + (l.valor || 0), 0);
  const despesas = filteredLans.filter(l => l.tipo === 'despesa').reduce((s, l) => s + (l.valor || 0), 0);
  const resultado = receitas - despesas;

  const margem = receitas > 0 ? (resultado / receitas) * 100 : 0;

  const despesasPorCategoria = {};
  filteredLans.filter(l => l.tipo === 'despesa').forEach(l => {
    const cat = l.categoria || 'outros';
    despesasPorCategoria[cat] = (despesasPorCategoria[cat] || 0) + (l.valor || 0);
  });

  const chartData = Object.entries(despesasPorCategoria).map(([cat, val]) => ({
    categoria: statusLabels[cat] || cat,
    valor: Math.round(val * 100) / 100,
  })).sort((a, b) => b.valor - a.valor);

  const parcelasRecebidas = filteredPars.filter(p => p.status === 'paga').reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
  const valoresAReceber = filteredConts
    .filter(c => c.status === 'ativo' || c.status === 'aguardando_assinatura')
    .reduce((s, c) => {
      const parcelasDoContrato = filteredPars.filter(p => p.contrato_id === c.id);
      const totalPago = parcelasDoContrato
        .filter(p => p.status === 'paga')
        .reduce((s2, p) => s2 + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
      const saldoDevedor = (c.valor_total || 0) - totalPago;
      return s + Math.max(0, saldoDevedor);
    }, 0);

  const valorContratos = filteredConts.reduce((s, c) => s + (c.valor_total || 0), 0);


  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Relatórios / DRE</h1>
          <p className="text-slate-500 text-sm mt-1">Demonstrativo de resultado e fluxo de caixa</p>
        </div>
        <div className="flex items-center gap-2">
        <PrintButton contentRef={contentRef} title="DRE / Relatórios" subtitle={selectedEmp === 'all' ? 'Consolidado (Todos)' : empreendimentos.find(e => e.id === selectedEmp)?.nome} />
        <Select value={selectedEmp} onValueChange={setSelectedEmp}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Projeto" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Consolidado (Todos)</SelectItem>
            {empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2"><TrendingUp className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Receitas</p></div>
          <p className="text-xl font-bold text-green-600">{formatCurrency(receitas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2"><TrendingDown className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Despesas</p></div>
          <p className="text-xl font-bold text-red-600">{formatCurrency(despesas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2"><Wallet className="w-4 h-4 text-slate-500" /><p className="text-xs text-slate-400">Resultado</p></div>
          <p className={`text-xl font-bold ${resultado >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(resultado)}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Margem: {margem.toFixed(1)}%</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2"><Building2 className="w-4 h-4 text-[#E07B39]" /><p className="text-xs text-slate-400">Valor Contratos</p></div>
          <p className="text-xl font-bold text-slate-700">{formatCurrency(valorContratos)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Despesas por Categoria Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-slate-500" />
            <h2 className="font-semibold text-slate-700 text-sm">Despesas por Categoria</h2>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="categoria" tick={{ fontSize: 11 }} stroke="#94a3b8" width={80} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={v => formatCurrency(v)} />
                <Bar dataKey="valor" fill="#E07B39" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-slate-400 text-center py-12">Sem dados de despesas.</p>}
        </div>

        {/* Fluxo de Caixa */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="w-4 h-4 text-slate-500" />
            <h2 className="font-semibold text-slate-700 text-sm">Fluxo de Caixa</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Parcelas Recebidas</span>
              <span className="font-medium text-green-600">{formatCurrency(parcelasRecebidas)}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Valores a Receber</span>
              <span className="font-medium text-yellow-600">{formatCurrency(valoresAReceber)}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Receitas Lançadas</span>
              <span className="font-medium text-green-600">{formatCurrency(receitas)}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Despesas Lançadas</span>
              <span className="font-medium text-red-600">{formatCurrency(despesas)}</span>
            </div>
            <div className="flex items-center justify-between py-2 bg-slate-50 -mx-5 px-5 rounded-b-xl">
              <span className="text-sm font-medium text-slate-700">Saldo Projetado</span>
              <span className={`font-bold ${(receitas + valoresAReceber) - despesas >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency((receitas + valoresAReceber) - despesas)}
              </span>
            </div>
          </div>
        </div>
      </div>


      {/* DRE Consolidado por Empreendimento */}
      <div>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-700 text-base">DRE Consolidado por Projeto</h2>
          <p className="text-slate-500 text-sm mt-1">Clique em um projeto para ver o demonstrativo completo de resultados</p>
        </div>
        <DREConsolidado
          empreendimentos={selectedEmp === 'all' ? empreendimentos : empreendimentos.filter(e => e.id === selectedEmp)}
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