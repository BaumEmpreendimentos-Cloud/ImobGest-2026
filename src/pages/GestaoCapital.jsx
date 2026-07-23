import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Landmark, Wallet, TrendingUp, LineChart, MessageSquarePlus, RefreshCw, History, MessageCircle } from 'lucide-react';
import CapitalFormDialog from '@/components/gestaoCapital/CapitalFormDialog';
import ComentarioFormDialog from '@/components/gestaoCapital/ComentarioFormDialog';

export default function GestaoCapital() {
  const { user } = useAuth();
  const podeGerenciar = user?.role === 'admin' || user?.role === 'gestor';
  const empresaId = user?.empresa_id;

  const [capitais, setCapitais] = useState([]);
  const [comentarios, setComentarios] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [comOpen, setComOpen] = useState(false);
  const [anoFiltro, setAnoFiltro] = useState('todos');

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
  const disponibilidades = ultimo
    ? (ultimo.saldo_conta || 0) + (ultimo.saldo_renda_fixa || 0) + (ultimo.saldo_renda_variavel || 0)
    : 0;
  const capitalTotal = disponibilidades + valoresAReceber.aReceber;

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

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1B3A5C] flex items-center justify-center">
            <Landmark className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Gestão de Capital</h1>
            <p className="text-slate-500 text-sm">Situação real do capital da empresa</p>
          </div>
        </div>
        {podeGerenciar && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setFormOpen(true)} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
              <RefreshCw className="w-4 h-4 mr-1" /> Atualizar Valores
            </Button>
            <Button onClick={() => setComOpen(true)} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
              <MessageSquarePlus className="w-4 h-4 mr-1" /> Adicionar Comentário
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Cards de disponibilidades */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card icon={<Wallet className="w-4 h-4" />} label="Saldo em Conta" value={ultimo?.saldo_conta || 0} date={ultimo?.data_referencia} />
            <Card icon={<TrendingUp className="w-4 h-4" />} label="Renda Fixa" value={ultimo?.saldo_renda_fixa || 0} />
            <Card icon={<LineChart className="w-4 h-4" />} label="Renda Variável" value={ultimo?.saldo_renda_variavel || 0} />
            <Card icon={<Landmark className="w-4 h-4" />} label="Valores a Receber" value={valoresAReceber.aReceber} calculated />
          </div>

          {/* Total */}
          <div className="bg-gradient-to-r from-[#1B3A5C] to-[#2a5380] rounded-xl p-5 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-white/70 text-sm">Capital Total (Disponibilidades + A Receber)</p>
                <p className="text-3xl font-bold">{formatCurrency(capitalTotal)}</p>
              </div>
              {ultimo && (
                <div className="text-right">
                  <p className="text-white/60 text-xs">Última atualização</p>
                  <p className="text-white text-sm font-medium">{formatDate(ultimo.data_referencia)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Valores a receber detalhe */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#E07B39]" /> Valores a Receber (Contratos Efetivados)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <Linha label="Total dos Contratos (Ativos/Quitados)" value={formatCurrency(valoresAReceber.totalContratos)} />
              <Linha label="Já Recebido (Parcelas Pagas)" value={formatCurrency(valoresAReceber.recebido)} />
              <Linha label="A Receber" value={formatCurrency(valoresAReceber.aReceber)} bold />
            </div>
            <p className="text-xs text-slate-400 mt-3">Calculado automaticamente com base nos contratos ativos/quitados e parcelas pagas.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2">Data</th>
                        <th className="text-right px-4 py-2">Conta</th>
                        <th className="text-right px-4 py-2">R. Fixa</th>
                        <th className="text-right px-4 py-2">R. Variável</th>
                        <th className="text-right px-4 py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {historico.map((c) => {
                        const tot = (c.saldo_conta || 0) + (c.saldo_renda_fixa || 0) + (c.saldo_renda_variavel || 0);
                        return (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2 text-slate-700 font-medium whitespace-nowrap">{formatDate(c.data_referencia)}</td>
                            <td className="px-4 py-2 text-right tabular-nums text-slate-600">{formatCurrency(c.saldo_conta || 0)}</td>
                            <td className="px-4 py-2 text-right tabular-nums text-slate-600">{formatCurrency(c.saldo_renda_fixa || 0)}</td>
                            <td className="px-4 py-2 text-right tabular-nums text-slate-600">{formatCurrency(c.saldo_renda_variavel || 0)}</td>
                            <td className="px-4 py-2 text-right tabular-nums font-semibold text-slate-800">{formatCurrency(tot)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              {historico.some((c) => c.comentario) && (
                <div className="border-t border-slate-100 p-4 space-y-2 max-h-48 overflow-y-auto">
                  {historico.filter((c) => c.comentario).map((c) => (
                    <div key={c.id} className="text-xs">
                      <span className="text-slate-400 font-medium">{formatDate(c.data_referencia)}:</span>{' '}
                      <span className="text-slate-600">{c.comentario}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comentários datados */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#1B3A5C]" /> Comentários do Fluxo de Caixa
                </h3>
              </div>
              <div className="p-4 space-y-3 max-h-[28rem] overflow-y-auto">
                {comentarios.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10">Nenhum comentário registrado.</p>
                ) : comentarios.map((c) => (
                  <div key={c.id} className="border-l-2 border-[#E07B39] pl-3 py-1">
                    <p className="text-xs text-slate-400 font-medium">{formatDateTime(c.data)}</p>
                    <p className="text-sm text-slate-700 mt-0.5 whitespace-pre-wrap">{c.texto}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <CapitalFormDialog open={formOpen} onOpenChange={setFormOpen} onSaved={carregar} empresaId={empresaId} />
      <ComentarioFormDialog open={comOpen} onOpenChange={setComOpen} onSaved={carregar} empresaId={empresaId} />
    </div>
  );
}

function Card({ icon, label, value, date, calculated }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-400 mb-1">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-xl font-bold text-slate-800 tabular-nums">{formatCurrency(value)}</p>
      {date ? <p className="text-[11px] text-slate-400 mt-1">ref. {formatDate(date)}</p>
        : calculated ? <p className="text-[11px] text-slate-400 mt-1">calculado</p> : null}
    </div>
  );
}

function Linha({ label, value, bold }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`tabular-nums ${bold ? 'text-lg font-bold text-slate-800' : 'text-slate-700'}`}>{value}</p>
    </div>
  );
}