import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Building2, DollarSign, TrendingDown, Receipt, ArrowRight, AlertCircle } from 'lucide-react';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);

  const loadData = async (silent) => {
    if (!silent) setLoading(true);
    try {
      const [emps, unis, lans, pars] = await Promise.all([
        base44.entities.Empreendimento.list('-created_date', 50),
        base44.entities.Unidade.list('-created_date', 200),
        base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
        base44.entities.Parcela.list('-created_date', 3000),
      ]);
      setEmpreendimentos(emps);
      setUnidades(unis);
      setLancamentos(lans);
      setParcelas(pars);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  usePullToRefresh(() => loadData(true));

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const receitaMes = lancamentos
    .filter(l => l.tipo === 'receita' && l.status === 'pago' && l.data_pagamento)
    .filter(l => {
      const d = new Date(l.data_pagamento);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, l) => sum + (l.valor || 0), 0);

  const despesaMes = lancamentos
    .filter(l => l.tipo === 'despesa' && l.status === 'pago' && l.data_pagamento)
    .filter(l => {
      const d = new Date(l.data_pagamento);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, l) => sum + (l.valor || 0), 0);

  const unidadesVendidas = unidades.filter(u => u.status === 'vendido').length;
  const unidadesDisponiveis = unidades.filter(u => u.status === 'disponivel').length;

  const proximosVencimentos = parcelas
    .filter(p => p.status === 'pendente' && p.data_vencimento)
    .filter(p => {
      const d = new Date(p.data_vencimento);
      const diff = (d - now) / (1000 * 60 * 60 * 24);
      return diff >= -30 && diff <= 30;
    })
    .sort((a, b) => new Date(a.data_vencimento) - new Date(b.data_vencimento))
    .slice(0, 8);

  const kpis = [
    { label: 'Unidades Vendidas', value: unidadesVendidas, sub: `${unidadesDisponiveis} disponíveis`, icon: Building2, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Receita do Mês', value: formatCurrency(receitaMes), sub: 'Pagamentos recebidos', icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Despesas do Mês', value: formatCurrency(despesaMes), sub: 'Pagamentos realizados', icon: TrendingDown, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Vencimentos Próximos', value: proximosVencimentos.length, sub: 'Parcelas pendentes', icon: Receipt, color: 'text-blue-600', bg: 'bg-blue-50' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Visão geral da operação</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg ${kpi.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-800">{kpi.value}</p>
              <p className="text-sm text-slate-500 mt-0.5">{kpi.label}</p>
              <p className="text-xs text-slate-400 mt-1">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Empreendimentos */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-700">Empreendimentos</h2>
            <Link to="/empreendimentos" className="text-xs text-[#E07B39] hover:underline flex items-center gap-1">
              Ver todos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {empreendimentos.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">Nenhum empreendimento cadastrado</div>
            ) : empreendimentos.slice(0, 5).map((emp) => (
              <Link key={emp.id} to={`/empreendimentos/${emp.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-700">{emp.nome}</p>
                  <p className="text-xs text-slate-400">{emp.cidade || '—'} / {emp.estado || '—'}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[emp.status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                  {statusLabels[emp.status] || emp.status}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Próximos Vencimentos */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-700">Próximos Vencimentos</h2>
            <Link to="/parcelas" className="text-xs text-[#E07B39] hover:underline flex items-center gap-1">
              Ver todas <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {proximosVencimentos.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">Nenhum vencimento próximo</div>
            ) : proximosVencimentos.map((par) => {
              const overdue = new Date(par.data_vencimento) < now;
              return (
                <div key={par.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    {overdue && <AlertCircle className="w-4 h-4 text-red-500" />}
                    <div>
                      <p className="text-sm font-medium text-slate-700">Parcela #{par.numero_parcela}</p>
                      <p className="text-xs text-slate-400">Venc: {formatDate(par.data_vencimento)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-700">{formatCurrency(par.valor_atualizado || par.valor_original)}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${overdue ? statusColors.atrasada : statusColors.pendente}`}>
                      {overdue ? 'Atrasada' : 'Pendente'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}