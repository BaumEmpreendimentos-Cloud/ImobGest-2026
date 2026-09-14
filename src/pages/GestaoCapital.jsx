import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Landmark, Wallet, TrendingUp, TrendingDown, LineChart, MessageSquarePlus, RefreshCw, History, MessageCircle, Eye, EyeOff, Pencil, PieChart, ArrowLeftRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CapitalFormDialog from '@/components/gestaoCapital/CapitalFormDialog';
import ComentarioFormDialog from '@/components/gestaoCapital/ComentarioFormDialog';
import EvolucaoCapitalChart from '@/components/gestaoCapital/EvolucaoCapitalChart';
import PrintButton from '@/components/PrintButton';

export default function GestaoCapital() {
  const contentRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const podeGerenciar = user?.role === 'admin' || user?.role === 'gestor';
  const empresaId = user?.empresa_id;

  const [capitais, setCapitais] = useState([]);
  const [comentarios, setComentarios] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [comOpen, setComOpen] = useState(false);
  const [anoFiltro, setAnoFiltro] = useState('todos');
  const [ocultarValores, setOcultarValores] = useState(false);

  const money = (v) => (ocultarValores ? '••••••' : formatCurrency(v));

  const carregar = async () => {
    setLoading(true);
    try {
      const [caps, coms, conts, pars] = await Promise.all([
        base44.entities.CapitalReal.list('-data_referencia', 500),
        base44.entities.ComentarioFluxoCaixa.list('-data', 500),
        base44.entities.Contrato.list('-updated_date', 500),
        base44.entities.Parcela.list('-updated_date', 1000),
      ]);
      setCapitais(caps || []);
      setComentarios(coms || []);
      setContratos(conts || []);
      setParcelas(pars || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); }, []);

  // Valores a receber: contratos efetivados (ativo/quitado) - parcelas pagas
  const valoresAReceber = useMemo(() => {
    const efetivados = (contratos || []).filter((c) => c.status === 'ativo' || c.status === 'quitado');
    const totalContratos = efetivados.reduce((s, c) => s + (c.valor_total || 0), 0);
    const idsEfetivados = new Set(efetivados.map((c) => c.id));
    const recebido = (parcelas || [])
      .filter((p) => idsEfetivados.has(p.contrato_id) && p.status === 'paga')
      .reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
    return { totalContratos, recebido, aReceber: Math.max(0, totalContratos - recebido) };
  }, [contratos, parcelas]);

  const ultimo = capitais[0] || null;
  const penultimo = capitais[1] || null;
  const disponibilidades = ultimo
    ? (ultimo.saldo_conta || 0) + (ultimo.saldo_renda_fixa || 0) + (ultimo.saldo_renda_variavel || 0)
    : 0;
  const capitalTotal = disponibilidades + valoresAReceber.aReceber;

  // Evolução do caixa: total atual vs. snapshot anterior
  const totalAnterior = penultimo
    ? (penultimo.saldo_conta || 0) + (penultimo.saldo_renda_fixa || 0) + (penultimo.saldo_renda_variavel || 0)
    : null;
  const evolucao = totalAnterior != null ? disponibilidades - totalAnterior : null;

  const anos = useMemo(() => {
    const set = new Set();
    (capitais || []).forEach((c) => {
      if (c.data_referencia) set.add(String(c.data_referencia).slice(0, 4));
    });
    return ['todos', ...Array.from(set).sort((a, b) => b.localeCompare(a))];
  }, [capitais]);

  const historico = useMemo(() => {
    let list = capitais;
    if (anoFiltro !== 'todos') list = list.filter((c) => String(c.data_referencia || '').slice(0, 4) === anoFiltro);
    return list;
  }, [capitais, anoFiltro]);

  // Mapa de snapshot anterior (capitais ordenado por data decrescente)
  const prevMap = useMemo(() => {
    const map = {};
    for (let i = 0; i < capitais.length; i++) {
      map[capitais[i].id] = capitais[i + 1] || null;
    }
    return map;
  }, [capitais]);

  const comentariosFiltrados = useMemo(() => {
    let list = comentarios;
    if (anoFiltro !== 'todos') list = list.filter((c) => String(c.data || '').slice(0, 4) === anoFiltro);
    return list;
  }, [comentarios, anoFiltro]);

  return (
    <div ref={contentRef} className="max-w-6xl mx-auto p-4 lg:p-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1B3A5C] flex items-center justify-center">
            <Landmark className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Gestão Financeira</h1>
            <p className="text-slate-500 text-sm">Situação real do capital da empresa</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Button onClick={() => navigate('/fluxo-caixa')} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <ArrowLeftRight className="w-4 h-4 mr-1" /> Fluxo de Caixa
          </Button>
          {podeGerenciar && (
            <Button onClick={() => navigate('/gestao-patrimonial')} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
              <PieChart className="w-4 h-4 mr-1" /> Gestão Patrimonial
            </Button>
          )}
          <PrintButton contentRef={contentRef} title="Gestão Financeira" />
          <Button onClick={() => setOcultarValores((v) => !v)} variant="outline" size="sm" className="border-slate-300 text-slate-500 hover:bg-slate-100">
            {ocultarValores ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
            {ocultarValores ? 'Mostrar valores' : 'Ocultar valores'}
          </Button>
          {podeGerenciar && (
            <>
              <Button onClick={() => { setEditRecord(null); setFormOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
                <RefreshCw className="w-4 h-4 mr-1" /> Atualizar Valores
              </Button>
              <Button onClick={() => setComOpen(true)} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
                <MessageSquarePlus className="w-4 h-4 mr-1" /> Adicionar Comentário
              </Button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Cards de disponibilidades */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card icon={<Wallet className="w-4 h-4" />} label="Saldo em Conta" value={ultimo?.saldo_conta || 0} date={ultimo?.data_referencia} hidden={ocultarValores} />
            <Card icon={<TrendingUp className="w-4 h-4" />} label="Renda Fixa" value={ultimo?.saldo_renda_fixa || 0} hidden={ocultarValores} />
            <Card icon={<LineChart className="w-4 h-4" />} label="Renda Variável" value={ultimo?.saldo_renda_variavel || 0} hidden={ocultarValores} />
            <Card icon={<Landmark className="w-4 h-4" />} label="Valores a Receber" value={valoresAReceber.aReceber} calculated hidden={ocultarValores} />
          </div>

          {/* Cards principais */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Disponibilidade de Caixa */}
            <div className="bg-gradient-to-br from-[#E07B39] to-[#c96a2e] rounded-xl p-5 text-white">
              <p className="text-white/80 text-sm">Disponibilidade de Caixa</p>
              <p className="text-2xl font-bold mt-1">{money(disponibilidades)}</p>
              {evolucao != null && (
                <p className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${evolucao >= 0 ? 'text-emerald-100' : 'text-red-100'}`}>
                  {evolucao >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {evolucao >= 0 ? '+' : ''}{money(evolucao)} vs. snapshot anterior
                </p>
              )}
            </div>

            {/* Valores a Receber */}
            <div className="bg-gradient-to-br from-[#1B3A5C] to-[#2a5380] rounded-xl p-5 text-white">
              <p className="text-white/70 text-sm">Valores a Receber</p>
              <p className="text-2xl font-bold mt-1">{money(valoresAReceber.aReceber)}</p>
              <p className="text-white/60 text-[11px] mt-1">Contratos ativos/quitados</p>
            </div>

            {/* Capital Total */}
            <div className="bg-gradient-to-br from-[#1B3A5C] to-[#2a5380] rounded-xl p-5 text-white">
              <p className="text-white/70 text-sm">Capital Total</p>
              <p className="text-2xl font-bold mt-1">{money(capitalTotal)}</p>
              {ultimo && (
                <p className="text-white/60 text-[11px] mt-1">Última atualização: {formatDate(ultimo.data_referencia)}</p>
              )}
            </div>
          </div>

          {/* Valores a receber detalhe */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#E07B39]" /> Valores a Receber (Contratos Efetivados)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <Linha label="Total dos Contratos (Ativos/Quitados)" value={money(valoresAReceber.totalContratos)} />
              <Linha label="Já Recebido (Parcelas Pagas)" value={money(valoresAReceber.recebido)} />
              <Linha label="A Receber" value={money(valoresAReceber.aReceber)} bold />
            </div>
            <p className="text-xs text-slate-400 mt-3">Calculado automaticamente com base nos contratos ativos/quitados e parcelas pagas.</p>
          </div>

          {/* Gráfico de evolução */}
          <EvolucaoCapitalChart historico={historico} valoresAReceberAtual={valoresAReceber.aReceber} ocultarValores={ocultarValores} />

          <div className="space-y-6">
            {/* Histórico */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#1B3A5C]" /> Histórico de Atualizações
                </h3>
                <div className="w-36">
                  <Select value={anoFiltro} onValueChange={setAnoFiltro}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {anos.map((a) => (
                        <SelectItem key={a} value={a}>{a === 'todos' ? 'Todos os anos' : a}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                {historico.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10">Nenhum registro no período.</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2">Data</th>
                        <th className="text-right px-4 py-2">Conta</th>
                        <th className="text-right px-4 py-2">R. Fixa</th>
                        <th className="text-right px-4 py-2">R. Variável</th>
                        <th className="text-right px-4 py-2">Total</th>
                        <th className="text-center px-4 py-2">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {historico.map((c) => {
                        const tot = (c.saldo_conta || 0) + (c.saldo_renda_fixa || 0) + (c.saldo_renda_variavel || 0);
                        const prev = prevMap[c.id];
                        const prevTot = prev ? (prev.saldo_conta || 0) + (prev.saldo_renda_fixa || 0) + (prev.saldo_renda_variavel || 0) : null;
                        return (
                          <React.Fragment key={c.id}>
                            <tr className="hover:bg-slate-50">
                              <td className="px-4 py-2 text-slate-700 font-medium whitespace-nowrap">{formatDate(c.data_referencia)}</td>
                              <EvoCell value={c.saldo_conta || 0} prevValue={prev?.saldo_conta} money={money} />
                              <EvoCell value={c.saldo_renda_fixa || 0} prevValue={prev?.saldo_renda_fixa} money={money} />
                              <EvoCell value={c.saldo_renda_variavel || 0} prevValue={prev?.saldo_renda_variavel} money={money} />
                              <EvoCell value={tot} prevValue={prevTot} money={money} bold />
                              <td className="px-4 py-2 text-center">
                                {podeGerenciar && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => { setEditRecord(c); setFormOpen(true); }}
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-slate-500" />
                                  </Button>
                                )}
                              </td>
                            </tr>
                            {c.comentario && (
                              <tr className="bg-slate-50/50">
                                <td colSpan={6} className="px-4 py-1.5 text-[11px] text-slate-500 italic">
                                  “{c.comentario}”
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Comentários */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#1B3A5C]" /> Comentários
                </h3>
              </div>
              <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                {comentariosFiltrados.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10">Nenhum comentário no período.</p>
                ) : comentariosFiltrados.map((c) => (
                  <div key={c.id} className="border-l-2 border-[#E07B39] pl-3 py-1">
                    <p className="text-[11px] text-slate-400 font-medium">{formatDateTime(c.data)}</p>
                    <p className="text-xs text-slate-700 mt-0.5 whitespace-pre-wrap">{c.texto}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <CapitalFormDialog open={formOpen} onOpenChange={(v) => { setFormOpen(v); if (!v) setEditRecord(null); }} onSaved={carregar} empresaId={empresaId} editRecord={editRecord} />
      <ComentarioFormDialog open={comOpen} onOpenChange={setComOpen} onSaved={carregar} empresaId={empresaId} />
    </div>
  );
}

function Card({ icon, label, value, date, calculated, hidden }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-400 mb-1">
        {icon}
        <span className="text-[11px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-lg font-bold text-slate-800 tabular-nums">{hidden ? '••••••' : formatCurrency(value)}</p>
      {date ? <p className="text-[11px] text-slate-400 mt-1">ref. {formatDate(date)}</p>
        : calculated ? <p className="text-[11px] text-slate-400 mt-1">calculado</p> : null}
    </div>
  );
}

function Linha({ label, value, bold }) {
  return (
    <div>
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className={`tabular-nums ${bold ? 'text-base font-bold text-slate-800' : 'text-sm text-slate-700'}`}>{value}</p>
    </div>
  );
}

function EvoCell({ value, prevValue, money, bold }) {
  const diff = prevValue != null ? value - prevValue : null;
  const pct = prevValue != null && prevValue !== 0 ? (diff / Math.abs(prevValue)) * 100 : null;
  const hasEvo = diff != null;
  const isPositive = diff >= 0;
  return (
    <td className={`px-4 py-2 text-right tabular-nums align-top ${bold ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
      {money(value)}
      {hasEvo && (
        <p className={`text-[9px] leading-tight ${isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
          {isPositive ? '+' : ''}{money(diff)}
          {pct != null ? ` (${isPositive ? '+' : ''}${pct.toFixed(1)}%)` : ''}
        </p>
      )}
    </td>
  );
}