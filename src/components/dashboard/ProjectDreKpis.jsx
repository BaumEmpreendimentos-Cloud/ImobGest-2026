import React from 'react';
import { Building2, TrendingUp, TrendingDown, HardHat, Wallet, PieChart } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export default function ProjectDreKpis({ empreendimento, lancamentos, contratos, parcelas, unidades, fasesObra, ocultar }) {
  const emp = empreendimento;
  if (!emp) return null;
  const money = (v) => (ocultar ? '••••••' : formatCurrency(v || 0));

  const empLans = lancamentos.filter(l => l.empreendimento_id === emp.id);
  const empConts = contratos.filter(c => c.empreendimento_id === emp.id);
  const empPars = parcelas.filter(p => p.empreendimento_id === emp.id);
  const empUnids = unidades.filter(u => u.empreendimento_id === emp.id);

  // VGV
  const vgvVendido = empConts.filter(c => c.status !== 'rescindido').reduce((s, c) => s + (c.valor_total || 0), 0);
  const vgvVender = empUnids.filter(u => u.status === 'disponivel').reduce((s, u) => s + (u.valor_tabela || 0), 0);
  const vgvTotal = vgvVendido + vgvVender;

  // Recebido
  const recebidoParcelas = empPars.filter(p => p.status === 'paga').reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
  const recebidoLancamentos = empLans.filter(l => l.tipo === 'receita' && l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);
  const recebido = recebidoParcelas + recebidoLancamentos;

  // Custos
  const custoMaterialPrevisto = ((emp.custo_m2 || 0) - (emp.custo_mao_obra_m2 || 0)) * (emp.metragem_construir || 0);
  const custoMaoObraPrevisto = (emp.custo_mao_obra_m2 || 0) * (emp.metragem_construir || 0);
  const custosObra = (emp.custo_m2 || 0) * (emp.metragem_construir || 0);
  const valorTerreno = emp.valor_terreno || 0;

  // Mão de obra paga
  const faseMaoObraIds = new Set((fasesObra || []).filter(f => norm(f.nome) === 'maodeobra').map(f => f.id));
  const maoObraPago = empLans.filter(l =>
    l.tipo === 'despesa' && l.status === 'pago' &&
    (norm(l.categoria) === 'maodeobra' || (l.fase_obra_id && faseMaoObraIds.has(l.fase_obra_id)))
  ).reduce((s, l) => s + (l.valor || 0), 0);

  // Despesas pagas
  const pagoDespesas = empLans.filter(l => l.tipo === 'despesa' && l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);
  const totalDespesasPagas = pagoDespesas + valorTerreno;
  const lucroLiquido = recebido - totalDespesasPagas;
  const saldoCaixa = recebido - totalDespesasPagas;

  // Gráfico de custos previsto (material vs mão de obra vs terreno)
  const custosChart = [
    { nome: 'Material', valor: custoMaterialPrevisto, cor: '#1B3A5C' },
    { nome: 'Mão de Obra', valor: custoMaoObraPrevisto, cor: '#E07B39' },
    { nome: 'Terreno', valor: valorTerreno, cor: '#64748b' },
  ].filter(d => d.valor > 0);

  const pctMaoObra = custoMaoObraPrevisto > 0 ? Math.min((maoObraPago / custoMaoObraPrevisto) * 100, 100) : 0;

  const kpis = [
    { label: 'VGV Total', value: money(vgvTotal), sub: `${empUnids.filter(u => u.status === 'vendido').length}/${empUnids.length} un. vendidas`, icon: Building2, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Custo Previsto', value: money(custosObra + valorTerreno), sub: 'Obra + terreno', icon: TrendingDown, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Mão de Obra', value: money(maoObraPago), sub: `Pago de ${formatCurrency(custoMaoObraPrevisto)} previsto`, icon: HardHat, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Resultado', value: money(lucroLiquido), sub: 'Receitas - despesas pagas', icon: lucroLiquido >= 0 ? TrendingUp : TrendingDown, color: lucroLiquido >= 0 ? 'text-green-600' : 'text-red-600', bg: lucroLiquido >= 0 ? 'bg-green-50' : 'bg-red-50' },
    { label: 'Saldo Caixa', value: money(saldoCaixa), sub: 'Recebido - despesas pagas', icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-lg ${kpi.bg} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <p className="text-xs text-slate-400">{kpi.label}</p>
              </div>
              <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Visual: Custos previstos + Mão de obra progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de custos previstos */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="w-4 h-4 text-slate-500" />
            <h2 className="font-semibold text-slate-700 text-sm">Composição de Custos Previstos</h2>
          </div>
          {custosChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={custosChart} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="nome" tick={{ fontSize: 12 }} stroke="#94a3b8" width={80} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={v => ocultar ? '••••••' : formatCurrency(v)} />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
                  {custosChart.map((d, i) => <Cell key={i} fill={d.cor} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-slate-400 text-center py-12">Sem custos previstos cadastrados.</p>}
        </div>

        {/* Progresso Mão de Obra */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <HardHat className="w-4 h-4 text-[#E07B39]" />
            <h2 className="font-semibold text-slate-700 text-sm">Desembolso de Mão de Obra</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-600">Pago / Previsto</span>
                <span className="text-sm font-medium text-slate-700">{pctMaoObra.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div className="h-full bg-[#E07B39] rounded-full transition-all" style={{ width: `${pctMaoObra}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Previsto</p>
                <p className="text-lg font-bold text-slate-700">{money(custoMaoObraPrevisto)}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Pago</p>
                <p className="text-lg font-bold text-green-600">{money(maoObraPago)}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">A Pagar</p>
                <p className="text-lg font-bold text-red-600">{money(Math.max(custoMaoObraPrevisto - maoObraPago, 0))}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Custo/m²</p>
                <p className="text-lg font-bold text-blue-600">{money(emp.custo_mao_obra_m2 || 0)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}