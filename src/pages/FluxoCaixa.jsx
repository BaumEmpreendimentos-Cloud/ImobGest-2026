import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wallet, TrendingUp, TrendingDown, AlertTriangle, LineChart as LineChartIcon, PiggyBank, CalendarClock, Landmark } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { Link } from 'react-router-dom';
import { buildFluxo, monthLabel, toMonthKey } from '@/lib/fluxoCaixa';
import MonthPicker from '@/components/fluxoCaixa/MonthPicker';
import PrintButton from '@/components/PrintButton';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function FluxoCaixa() {
  const contentRef = useRef(null);
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [obras, setObras] = useState([]);
  const [cronogramas, setCronogramas] = useState([]);
  const [saldoInicial, setSaldoInicial] = useState(0);
  const [obraId, setObraId] = useState('all');
  const [saldosMensais, setSaldosMensais] = useState([]);
  const [capitals, setCapitals] = useState([]);

  const now = new Date();
  const curKey = toMonthKey(now);
  const [startKey, setStartKey] = useState(curKey);
  const [endKey, setEndKey] = useState(toMonthKey(new Date(now.getFullYear(), now.getMonth() + 12, 1)));

  const loadData = async () => {
    setLoading(true);
    try {
      const [lans, parcs, emps, crons, caps] = await Promise.all([
        base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
        base44.entities.Parcela.list('-created_date', 5000),
        base44.entities.Empreendimento.list('-created_date', 200),
        base44.entities.CronogramaObra.list('-created_date', 500),
        base44.entities.CapitalReal.list('-data_referencia', 500),
      ]);
      setLancamentos(lans);
      setParcelas(parcs);
      setObras(emps);
      setCronogramas(crons);
      setCapitals(caps);
      let saldo = 0;
      if (caps && caps.length > 0) {
        const ultimoCap = caps[0];
        saldo = (ultimoCap.saldo_conta || 0) + (ultimoCap.saldo_renda_fixa || 0) + (ultimoCap.saldo_renda_variavel || 0);
      }
      if (user?.empresa_id) {
        const sm = await base44.entities.SaldoCaixaMensal.list('-created_date', 500).catch(() => []);
        setSaldosMensais(sm);
      } else {
        setSaldosMensais([]);
      }
      setSaldoInicial(saldo);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const saldosMap = useMemo(() => {
    const m = {};
    saldosMensais.forEach(s => { if (s.mes_referencia) m[s.mes_referencia] = s.valor || 0; });
    return m;
  }, [saldosMensais]);

  const capitalMensalMap = useMemo(() => {
    const m = {};
    capitals.forEach(c => {
      if (c.data_referencia) {
        const key = toMonthKey(c.data_referencia);
        if (key) {
          m[key] = (c.saldo_conta || 0) + (c.saldo_renda_fixa || 0) + (c.saldo_renda_variavel || 0);
        }
      }
    });
    return m;
  }, [capitals]);

  const mergedSaldosMap = useMemo(() => ({ ...saldosMap, ...capitalMensalMap }), [saldosMap, capitalMensalMap]);

  const fluxo = useMemo(() => buildFluxo({
    lancamentos, parcelas, obras, cronogramas, obraId, startKey, endKey,
    saldoInicial: obraId === 'all' ? saldoInicial : 0,
    saldosMensais: obraId === 'all' ? mergedSaldosMap : {},
    saldoInicialMes: curKey,
  }), [lancamentos, parcelas, obras, cronogramas, obraId, startKey, endKey, saldoInicial, mergedSaldosMap, curKey]);

  const fluxoConsolidado = useMemo(() => buildFluxo({
    lancamentos, parcelas, obras, cronogramas, obraId: 'all', startKey, endKey,
    saldoInicial, saldosMensais: mergedSaldosMap, saldoInicialMes: curKey,
  }), [lancamentos, parcelas, obras, cronogramas, startKey, endKey, saldoInicial, mergedSaldosMap, curKey]);

  const saldoAtual = useMemo(() => {
    const row = fluxo.rows.find((r) => r.key === curKey);
    return row ? row.saldoAcumulado : (obraId === 'all' ? saldoInicial : 0);
  }, [fluxo, curKey, saldoInicial, obraId]);

  const saldoFinal = fluxo.rows.length ? fluxo.rows[fluxo.rows.length - 1].saldoAcumulado : saldoInicial;

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;
  }

  const chartData = fluxo.rows.map((r) => ({
    name: monthLabel(r.key),
    Receitas: Math.round(r.receitas),
    Despesas: Math.round(r.despesas),
    'Prev. Cronograma': Math.round(r.previstoCronograma),
    'Saldo Acumulado': Math.round(r.saldoAcumulado),
  }));

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
            <LineChartIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Fluxo de Caixa</h1>
            <p className="text-slate-500 text-sm">Receitas x despesas x desembolso previsto (cronograma) e saldo de caixa</p>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="text-xs">Projeto</Label>
            <Select value={obraId} onValueChange={(v) => {
              setObraId(v);
              setStartKey(curKey);
              setEndKey(toMonthKey(new Date(now.getFullYear(), now.getMonth() + 12, 1)));
            }}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Geral (todas as obras)</SelectItem>
                {[...obras].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')).map((o) => <SelectItem key={o.id} value={o.id}>{o.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Início</Label>
            <MonthPicker value={startKey} onChange={setStartKey} className="w-40" />
          </div>
          <div>
            <Label className="text-xs">Fim</Label>
            <MonthPicker value={endKey} onChange={setEndKey} className="w-40" />
          </div>
          <PrintButton contentRef={contentRef} title="Fluxo de Caixa" subtitle={`${monthLabel(startKey)} a ${monthLabel(endKey)}`} />
        </div>
      </div>

      {obraId === 'all' && fluxo.alerta && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-red-700">
            <strong>Atenção: caixa projetado negativo.</strong> A partir de <strong>{monthLabel(fluxo.alerta.mes)}</strong> o saldo acumulado fica em <strong>{formatCurrency(fluxo.alerta.saldo)}</strong>. Pode faltar recurso neste período — considere aporte ou antecipação de receitas.
          </div>
        </div>
      )}

      {obraId !== 'all' && fluxoConsolidado.alerta && (
        <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-700">
            <strong>Lembrete: caixa consolidado da empresa projetado negativo.</strong> Na visão geral (todas as obras), a partir de <strong>{monthLabel(fluxoConsolidado.alerta.mes)}</strong> o saldo acumulado fica em <strong>{formatCurrency(fluxoConsolidado.alerta.saldo)}</strong>. Considere aporte ou antecipação de receitas.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><PiggyBank className="w-4 h-4 text-[#1B3A5C]" /><p className="text-xs text-slate-400">Saldo atual ({monthLabel(curKey)})</p></div>
          <p className={`text-xl font-bold ${saldoAtual >= 0 ? 'text-[#1B3A5C]' : 'text-red-600'}`}>{formatCurrency(saldoAtual)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Receitas (período)</p></div>
          <p className="text-xl font-bold text-green-600">{formatCurrency(fluxo.totals.receitas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Despesas (período)</p></div>
          <p className="text-xl font-bold text-red-600">{formatCurrency(fluxo.totals.despesas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><CalendarClock className="w-4 h-4 text-amber-500" /><p className="text-xs text-slate-400">Desembolso previsto (cronograma)</p></div>
          <p className="text-xl font-bold text-amber-600">{formatCurrency(fluxo.totals.previstoCronograma)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {obraId === 'all' && (
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <Label className="text-xs text-slate-400">Saldo inicial de caixa — {monthLabel(curKey)}</Label>
            <p className="text-xl font-bold text-[#1B3A5C] mt-2">{formatCurrency(saldoInicial)}</p>
            <p className="text-[11px] text-slate-400 mt-1">Saldo de disponibilidades (conta + renda fixa + renda variável) — atualizado via Gestão de Capital. Ponto de partida do saldo acumulado para projetar fluxos futuros.</p>
            {user?.empresa_id && (
              <Link
                to="/gestao-capital"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1B3A5C] hover:text-[#E07B39] no-select"
              >
                <Landmark className="w-3.5 h-3.5" />
                Gestão de Capital
              </Link>
            )}
          </div>
        )}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-slate-500" /><p className="text-xs text-slate-400">Saldo projetado final</p></div>
          <p className={`text-xl font-bold ${saldoFinal >= 0 ? 'text-[#1B3A5C]' : 'text-red-600'}`}>{formatCurrency(saldoFinal)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Saldo acumulado ao fim do período ({monthLabel(endKey)}).</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-slate-500" /><p className="text-xs text-slate-400">Desvio despesas vs cronograma</p></div>
          <p className={`text-xl font-bold ${(fluxo.totals.despesas - fluxo.totals.previstoCronograma) <= 0 ? 'text-green-600' : 'text-amber-600'}`}>
            {formatCurrency(fluxo.totals.despesas - fluxo.totals.previstoCronograma)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Negativo = gastou menos que o previsto; positivo = acima do previsto.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-3">Receitas x Despesas x Previsto (Cronograma) e Saldo Acumulado</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
              <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Receitas" fill="#16a34a" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Despesas" fill="#dc2626" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Prev. Cronograma" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              <Line type="monotone" dataKey="Saldo Acumulado" stroke="#1B3A5C" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-3 py-2">Mês</th>
              <th className="text-right px-3 py-2">Receitas</th>
              <th className="text-right px-3 py-2">Despesas</th>
              <th className="text-right px-3 py-2">Prev. Cronograma</th>
              <th className="text-right px-3 py-2">Saldo do Mês</th>
              <th className="text-right px-3 py-2">Saldo Acumulado</th>
              <th className="text-right px-3 py-2">Desvio vs Cronog.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {fluxo.rows.map((r) => (
              <tr key={r.key} className={r.saldoAcumulado < 0 ? 'bg-red-50' : 'hover:bg-slate-50'}>
                <td className="px-3 py-2 font-medium text-slate-700">{monthLabel(r.key)}</td>
                <td className="px-3 py-2 text-right text-green-600">{formatCurrency(r.receitas)}</td>
                <td className="px-3 py-2 text-right text-red-600">{formatCurrency(r.despesas)}</td>
                <td className="px-3 py-2 text-right text-amber-600">{formatCurrency(r.previstoCronograma)}</td>
                <td className={`px-3 py-2 text-right font-medium ${r.saldoMes >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(r.saldoMes)}</td>
                <td className={`px-3 py-2 text-right font-bold ${r.saldoAcumulado >= 0 ? 'text-[#1B3A5C]' : 'text-red-600'}`}>{formatCurrency(r.saldoAcumulado)}</td>
                <td className={`px-3 py-2 text-right ${r.desvio <= 0 ? 'text-green-600' : 'text-amber-600'}`}>{formatCurrency(r.desvio)}</td>
              </tr>
            ))}
            {fluxo.rows.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-slate-400">Sem dados para o período selecionado.</td></tr>}
          </tbody>
          <tfoot className="bg-slate-50 font-semibold text-slate-700">
            <tr>
              <td className="px-3 py-2">Total</td>
              <td className="px-3 py-2 text-right text-green-600">{formatCurrency(fluxo.totals.receitas)}</td>
              <td className="px-3 py-2 text-right text-red-600">{formatCurrency(fluxo.totals.despesas)}</td>
              <td className="px-3 py-2 text-right text-amber-600">{formatCurrency(fluxo.totals.previstoCronograma)}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(fluxo.totals.saldoMes)}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(saldoFinal)}</td>
              <td className="px-3 py-2 text-right">{formatCurrency(fluxo.totals.despesas - fluxo.totals.previstoCronograma)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="text-xs text-slate-400 mt-4">
        <strong>Como é calculado:</strong> receitas/despesas consideram lançamentos pagos (pela data de pagamento) e pendentes/previstos (pela data prevista de pagamento ou vencimento). Lançamentos recorrentes são projetados automaticamente até o fim do período ou a data "repetir até". O "Prev. Cronograma" usa o cronograma da obra; se inexistente, distribui o orçamento total da obra pelo prazo (em meses) a partir da data de início. Na visão geral, o saldo acumulado parte do saldo de disponibilidades do mês atual (saldo em conta + renda fixa + renda variável, registrado em Gestão de Capital) e projeta os fluxos futuros a partir dele; meses anteriores utilizam os saldos salvos por período (quando houver) ou apenas o fluxo do mês. Na visão por obra, o saldo acumulado parte de zero.
      </p>

    </div>
  );
}