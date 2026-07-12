import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, TrendingDown, Wallet, Building2, Layers } from 'lucide-react';
import { formatCurrency, statusLabels } from '@/lib/format';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function Relatorios() {
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [emps, lans, pars, conts, itens] = await Promise.all([
          base44.entities.Empreendimento.list('-created_date', 100),
          base44.entities.LancamentoFinanceiro.list('-created_date', 500),
          base44.entities.Parcela.list('-created_date', 500),
          base44.entities.Contrato.list('-created_date', 200),
          base44.entities.ItemNota.list('-created_date', 500),
        ]);
        setEmpreendimentos(emps);
        setLancamentos(lans);
        setParcelas(pars);
        setContratos(conts);
        setItensNota(itens);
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
  const parcelasPendentes = filteredPars.filter(p => p.status === 'pendente').reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);

  const valorContratos = filteredConts.reduce((s, c) => s + (c.valor_total || 0), 0);

  // Custos por Fase de Obra
  const filteredItens = itensNota.filter(i => selectedEmp === 'all' || i.empreendimento_id === selectedEmp);
  const custosPorFase = {};
  filteredItens.forEach(i => {
    const fase = i.fase_obra_nome || 'Não classificado';
    custosPorFase[fase] = (custosPorFase[fase] || 0) + (i.valor_total || 0);
  });
  const custosFaseData = Object.entries(custosPorFase)
    .map(([fase, val]) => ({ fase, valor: Math.round(val * 100) / 100 }))
    .sort((a, b) => b.valor - a.valor);
  const totalCustosFase = custosFaseData.reduce((s, d) => s + d.valor, 0);

  // DRE by empreendimento
  const dreByEmp = empreendimentos.map(emp => {
    const lans = lancamentos.filter(l => l.empreendimento_id === emp.id);
    const rec = lans.filter(l => l.tipo === 'receita').reduce((s, l) => s + (l.valor || 0), 0);
    const desp = lans.filter(l => l.tipo === 'despesa').reduce((s, l) => s + (l.valor || 0), 0);
    return { nome: emp.nome, receitas: Math.round(rec * 100) / 100, despesas: Math.round(desp * 100) / 100, resultado: Math.round((rec - desp) * 100) / 100 };
  }).filter(d => d.receitas > 0 || d.despesas > 0);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Relatórios / DRE</h1>
          <p className="text-slate-500 text-sm mt-1">Demonstrativo de resultado e fluxo de caixa</p>
        </div>
        <Select value={selectedEmp} onValueChange={setSelectedEmp}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Empreendimento" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Consolidado (Todos)</SelectItem>
            {empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
          </SelectContent>
        </Select>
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
              <span className="text-sm text-slate-600">Parcelas a Receber</span>
              <span className="font-medium text-yellow-600">{formatCurrency(parcelasPendentes)}</span>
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
              <span className={`font-bold ${(receitas + parcelasPendentes) - despesas >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency((receitas + parcelasPendentes) - despesas)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Custos por Fase de Obra */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#E07B39]" />
          <h2 className="font-semibold text-slate-700 text-sm">Custos por Fase de Obra</h2>
        </div>
        {custosFaseData.length > 0 ? (
          <>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-2">Fase</th>
                  <th className="text-right px-4 py-2">Valor</th>
                  <th className="text-right px-4 py-2 w-24">% do Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {custosFaseData.map(d => (
                  <tr key={d.fase} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-700">{d.fase}</td>
                    <td className="px-4 py-2 text-right text-red-600">{formatCurrency(d.valor)}</td>
                    <td className="px-4 py-2 text-right text-slate-500">{totalCustosFase > 0 ? ((d.valor / totalCustosFase) * 100).toFixed(1) : '0'}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-medium">
                <tr>
                  <td className="px-4 py-2 text-slate-700">Total</td>
                  <td className="px-4 py-2 text-right text-[#1B3A5C]">{formatCurrency(totalCustosFase)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">100%</td>
                </tr>
              </tfoot>
            </table>
          </>
        ) : <p className="text-sm text-slate-400 text-center py-8">Nenhum item de nota importado com fase vinculada.</p>}
      </div>

      {/* DRE por Empreendimento */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-700 text-sm">DRE por Empreendimento</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Empreendimento</th>
              <th className="text-right px-4 py-2">Receitas</th>
              <th className="text-right px-4 py-2">Despesas</th>
              <th className="text-right px-4 py-2">Resultado</th>
              <th className="text-right px-4 py-2">Margem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {dreByEmp.map(d => {
              const m = d.receitas > 0 ? (d.resultado / d.receitas) * 100 : 0;
              return (
                <tr key={d.nome} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-700">{d.nome}</td>
                  <td className="px-4 py-2 text-right text-green-600">{formatCurrency(d.receitas)}</td>
                  <td className="px-4 py-2 text-right text-red-600">{formatCurrency(d.despesas)}</td>
                  <td className={`px-4 py-2 text-right font-medium ${d.resultado >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(d.resultado)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{m.toFixed(1)}%</td>
                </tr>
              );
            })}
            {dreByEmp.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-400">Sem dados financeiros por empreendimento.</td></tr>}
          </tbody>
          {dreByEmp.length > 0 && (
            <tfoot className="bg-slate-50 font-medium">
              <tr>
                <td className="px-4 py-2 text-slate-700">Total Consolidado</td>
                <td className="px-4 py-2 text-right text-green-600">{formatCurrency(dreByEmp.reduce((s, d) => s + d.receitas, 0))}</td>
                <td className="px-4 py-2 text-right text-red-600">{formatCurrency(dreByEmp.reduce((s, d) => s + d.despesas, 0))}</td>
                <td className={`px-4 py-2 text-right ${dreByEmp.reduce((s, d) => s + d.resultado, 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(dreByEmp.reduce((s, d) => s + d.resultado, 0))}</td>
                <td className="px-4 py-2 text-right text-slate-500">{dreByEmp.reduce((s, d) => s + d.receitas, 0) > 0 ? ((dreByEmp.reduce((s, d) => s + d.resultado, 0) / dreByEmp.reduce((s, d) => s + d.receitas, 0)) * 100).toFixed(1) : '0'}%</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}