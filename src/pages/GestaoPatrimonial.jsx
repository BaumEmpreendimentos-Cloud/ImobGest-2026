import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ArrowLeft, Plus, CalendarClock, Eye, EyeOff, Loader2, Landmark } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';
import {
  currentMonthKey, nextMonthKey, monthRange, liquidezPessoa,
  bemAtivoNaTela, TIPO_LABELS, PESSOA_LABELS,
} from '@/lib/patrimonial';
import BemPatrimonialFormDialog from '@/components/patrimonial/BemPatrimonialFormDialog';
import BemCard from '@/components/patrimonial/BemCard';
import BensMatrixTable from '@/components/patrimonial/BensMatrixTable';
import EvolucaoTodosBensChart from '@/components/patrimonial/EvolucaoTodosBensChart';
import VenderBemDialog from '@/components/patrimonial/VenderBemDialog';

const TIPOS_ORDEM = ['imovel', 'movel', 'liquidez'];
const PERIODOS = [
  { value: 6, label: 'Últimos 6 meses' },
  { value: 12, label: 'Últimos 12 meses' },
  { value: 24, label: 'Últimos 24 meses' },
  { value: 36, label: 'Últimos 36 meses' },
];

export default function GestaoPatrimonial() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const podeGerenciar = user?.role === 'admin' || user?.role === 'gestor';
  const empresaId = user?.empresa_id;

  const [bens, setBens] = useState([]);
  const [historicos, setHistoricos] = useState([]);
  const [capitais, setCapitais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apurando, setApurando] = useState(false);
  const [pessoaFiltro, setPessoaFiltro] = useState('todas');
  const [ocultar, setOcultar] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editBem, setEditBem] = useState(null);
  const [venderOpen, setVenderOpen] = useState(false);
  const [bemVender, setBemVender] = useState(null);
  const [bemExcluir, setBemExcluir] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [periodo, setPeriodo] = useState(6);
  const syncedRef = useRef(false);
  const syncedEstoqueRef = useRef(false);

  const carregar = async () => {
    setLoading(true);
    try {
      const [bs, hs, caps, unis, emps, conts, pars] = await Promise.all([
        base44.entities.BemPatrimonial.list('-updated_date', 500),
        base44.entities.HistoricoBem.list('-mes_referencia', 5000),
        base44.entities.CapitalReal.list('-data_referencia', 500),
        base44.entities.Unidade.list('-created_date', 1000),
        base44.entities.Empreendimento.list('-created_date', 200),
        base44.entities.Contrato.list('-updated_date', 500),
        base44.entities.Parcela.list('-updated_date', 2000),
      ]);
      setBens(bs || []);
      setHistoricos(hs || []);
      setCapitais(caps || []);
      return { bens: bs || [], historicos: hs || [], capitais: caps || [], unidades: unis || [], empreendimentos: emps || [], contratos: conts || [], parcelas: pars || [] };
    } catch (e) {
      console.error(e);
      return { bens: [], historicos: [], capitais: [], unidades: [], empreendimentos: [], contratos: [], parcelas: [] };
    } finally {
      setLoading(false);
    }
  };

  // Sincroniza bens de liquidez com TODOS os lançamentos da Gestão de Capital,
  // criando/atualizando histórico mês a mês para cada capital registrado.
  const sincronizarLiquidez = async (data) => {
    if (syncedRef.current) return false;
    syncedRef.current = true;
    const caps = (data.capitais || [])
      .filter((c) => c.data_referencia)
      .sort((a, b) => (a.data_referencia || '').localeCompare(b.data_referencia || ''));
    const ativos = (data.bens || []).filter(
      (b) => b.ativo !== false && b.tipo === 'liquidez' && !b.vendido && !(b.comentarios || '').includes('[AUTO-CONTRATOS]')
    );
    if (caps.length === 0 || ativos.length === 0) return false;

    // Capital mais recente para atualizar o valor corrente do bem
    const capitalRecente = caps[caps.length - 1];
    const mesAtual = currentMonthKey();

    // Mapa mes -> capital (YYYY-MM a partir de data_referencia)
    const capsPorMes = {};
    caps.forEach((c) => {
      const mes = String(c.data_referencia).slice(0, 7);
      // Mantém o mais recente dentro do mesmo mês
      if (!capsPorMes[mes] || (c.data_referencia || '') > (capsPorMes[mes].data_referencia || '')) {
        capsPorMes[mes] = c;
      }
    });

    const histToCreate = [];
    const histToUpdate = [];
    const bemUpdates = [];

    ativos.forEach((bem) => {
      Object.entries(capsPorMes).forEach(([mes, capital]) => {
        if (bem.mes_referencia && mes < bem.mes_referencia) return;
        if (bem.vendido && bem.mes_venda && mes > bem.mes_venda) return;
        const novoValor = liquidezPessoa(capital, bem.pessoa);
        const novoLiquido = novoValor - (bem.dividas_vinculadas || 0);
        const existente = (data.historicos || []).find(
          (h) => h.bem_id === bem.id && h.mes_referencia === mes
        );
        if (existente) {
          if (existente.origem === 'liquidez' && existente.valor_liquido !== novoLiquido) {
            histToUpdate.push({ id: existente.id, valor_mercado: novoValor, valor_liquido: novoLiquido });
          }
        } else {
          histToCreate.push({
            empresa_id: bem.empresa_id || empresaId || undefined,
            bem_id: bem.id, pessoa: bem.pessoa, tipo: bem.tipo, bem_nome: bem.nome,
            mes_referencia: mes, valor_mercado: novoValor,
            dividas_vinculadas: bem.dividas_vinculadas || 0,
            valor_liquido: novoLiquido, origem: 'liquidez',
          });
        }
      });

      // Atualiza valor corrente do bem com o capital mais recente
      const valorRecente = liquidezPessoa(capitalRecente, bem.pessoa);
      const liquidoRecente = valorRecente - (bem.dividas_vinculadas || 0);
      if (valorRecente !== (bem.valor_mercado || 0)) {
        bemUpdates.push({ id: bem.id, valor_mercado: valorRecente, valor_liquido: liquidoRecente });
      }
    });

    try {
      if (histToCreate.length) await base44.entities.HistoricoBem.bulkCreate(histToCreate);
      if (histToUpdate.length) await base44.entities.HistoricoBem.bulkUpdate(histToUpdate);
      if (bemUpdates.length) await base44.entities.BemPatrimonial.bulkUpdate(bemUpdates);
      if (histToCreate.length || histToUpdate.length || bemUpdates.length) {
        toast({
          description: `Liquidez sincronizada com a Gestão Financeira: ${histToCreate.length} registros criados, ${histToUpdate.length} atualizados.`,
        });
      }
      return histToCreate.length > 0 || histToUpdate.length > 0 || bemUpdates.length > 0;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  // Sincroniza bens PJ a partir do Estoque (imóveis não vendidos) e dos
  // valores a receber de contratos efetivados (ativos/quitados - parcelas pagas).
  const sincronizarEstoqueContratos = async (data) => {
    if (syncedEstoqueRef.current) return false;
    syncedEstoqueRef.current = true;
    const unis = data.unidades || [];
    const emps = data.empreendimentos || [];
    const conts = data.contratos || [];
    const pars = data.parcelas || [];
    const bensExistentes = data.bens || [];
    const mesAtual = currentMonthKey();
    const empName = (eid) => emps.find((e) => e.id === eid)?.nome || 'Sem projeto';

    const toCreate = [];
    const toUpdate = [];
    const toDelete = [];

    // 1. Imóveis do estoque (PJ, tipo imovel) — apenas unidades não vendidas
    const unisNaoVendidas = unis.filter((u) => u.status !== 'vendido');
    const bensAutoEstoque = bensExistentes.filter((b) => (b.comentarios || '').includes('[AUTO-ESTOQUE:'));
    const bemByUnidade = {};
    bensAutoEstoque.forEach((b) => {
      const match = (b.comentarios || '').match(/\[AUTO-ESTOQUE:([^\]]+)\]/);
      if (match) bemByUnidade[match[1]] = b;
    });

    unisNaoVendidas.forEach((u) => {
      const valor = u.valor_tabela || 0;
      const nome = `Imóvel ${empName(u.empreendimento_id)} - ${u.numero || ''}`.trim();
      const existente = bemByUnidade[u.id];
      if (existente) {
        if (existente.valor_mercado !== valor || existente.nome !== nome) {
          toUpdate.push({ id: existente.id, valor_mercado: valor, valor_liquido: valor, nome });
        }
      } else {
        toCreate.push({
          empresa_id: u.empresa_id || empresaId || undefined,
          pessoa: 'juridica', tipo: 'imovel', nome,
          mes_referencia: mesAtual, valor_mercado: valor,
          dividas_vinculadas: 0, valor_liquido: valor,
          ativo: true, comentarios: `[AUTO-ESTOQUE:${u.id}]`,
        });
      }
    });

    // Bens de unidades que foram vendidas ou removidas do estoque
    const unisIds = new Set(unisNaoVendidas.map((u) => u.id));
    bensAutoEstoque.forEach((b) => {
      const match = (b.comentarios || '').match(/\[AUTO-ESTOQUE:([^\]]+)\]/);
      if (match && !unisIds.has(match[1])) toDelete.push(b);
    });

    // 2. Valores a receber de contratos efetivados (PJ, tipo liquidez)
    const efetivados = conts.filter((c) => c.status === 'ativo' || c.status === 'quitado');
    const totalContratos = efetivados.reduce((s, c) => s + (c.valor_total || 0), 0);
    const idsEfetivados = new Set(efetivados.map((c) => c.id));
    const recebido = pars
      .filter((p) => idsEfetivados.has(p.contrato_id) && p.status === 'paga')
      .reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
    const aReceber = Math.max(0, totalContratos - recebido);

    const bemContratos = bensExistentes.find((b) => (b.comentarios || '').includes('[AUTO-CONTRATOS]'));
    if (bemContratos) {
      if (bemContratos.valor_mercado !== aReceber) {
        toUpdate.push({ id: bemContratos.id, valor_mercado: aReceber, valor_liquido: aReceber });
      }
    } else if (aReceber > 0) {
      toCreate.push({
        empresa_id: empresaId || undefined,
        pessoa: 'juridica', tipo: 'liquidez', nome: 'Valores a Receber - Contratos',
        mes_referencia: mesAtual, valor_mercado: aReceber,
        dividas_vinculadas: 0, valor_liquido: aReceber,
        ativo: true, comentarios: '[AUTO-CONTRATOS]',
      });
    }

    try {
      if (toCreate.length) await base44.entities.BemPatrimonial.bulkCreate(toCreate);
      if (toUpdate.length) await base44.entities.BemPatrimonial.bulkUpdate(toUpdate);
      for (const b of toDelete) {
        await base44.entities.HistoricoBem.deleteMany({ bem_id: b.id }).catch(() => {});
        await base44.entities.BemPatrimonial.delete(b.id).catch(() => {});
      }
      if (toCreate.length || toUpdate.length || toDelete.length) {
        toast({
          description: `Estoque e contratos sincronizados: ${toCreate.length} bens criados, ${toUpdate.length} atualizados, ${toDelete.length} removidos.`,
        });
      }
      return toCreate.length > 0 || toUpdate.length > 0 || toDelete.length > 0;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  useEffect(() => {
    (async () => {
      const data = await carregar();
      const changed1 = await sincronizarEstoqueContratos(data);
      const changed2 = await sincronizarLiquidez(data);
      if (changed1 || changed2) {
        await carregar();
      }
    })();
  }, []);

  const ultimoCapital = capitais[0] || null;
  const mesAtual = currentMonthKey();
  const meses = useMemo(() => monthRange(periodo, mesAtual), [periodo, mesAtual]);

  // Bens ativos na tela (exclui vendidos cujo mês da venda já passou)
  const bensAtivos = useMemo(() => bens.filter((b) => bemAtivoNaTela(b, mesAtual)), [bens, mesAtual]);

  const bensFiltrados = useMemo(() => {
    let list = bensAtivos;
    if (pessoaFiltro !== 'todas') list = list.filter((b) => b.pessoa === pessoaFiltro);
    return list;
  }, [bensAtivos, pessoaFiltro]);

  const bensPorTipo = useMemo(() => {
    const map = {};
    TIPOS_ORDEM.forEach((t) => { map[t] = []; });
    bensFiltrados.forEach((b) => {
      if (map[b.tipo]) map[b.tipo].push(b);
    });
    return map;
  }, [bensFiltrados]);

  // Bens para a matriz e gráfico: todos não excluídos (vendidos aparecem até o mês da venda)
  const bensParaMatriz = useMemo(() => {
    let list = bens.filter((b) => b.ativo !== false);
    if (pessoaFiltro !== 'todas') list = list.filter((b) => b.pessoa === pessoaFiltro);
    return list;
  }, [bens, pessoaFiltro]);

  // Totais por pessoa (card list ativa)
  const totais = useMemo(() => {
    const acc = { fisica: 0, juridica: 0 };
    bensAtivos.forEach((b) => {
      acc[b.pessoa] = (acc[b.pessoa] || 0) + (b.valor_liquido || 0);
    });
    return acc;
  }, [bensAtivos]);

  const money = (v) => (ocultar ? '••••••' : formatCurrency(v || 0));

  // Apuração mensal: replica valores mês a mês até o mês corrente
  const handleApuracao = async () => {
    setApurando(true);
    try {
      const ativos = bens.filter((b) => b.ativo !== false && !b.vendido);
      const toCreate = [];

      ativos.forEach((bem) => {
        const histDoBem = historicos
          .filter((h) => h.bem_id === bem.id)
          .sort((a, b) => (a.mes_referencia || '').localeCompare(b.mes_referencia || ''));
        const ultimo = histDoBem[histDoBem.length - 1];

        if (bem.tipo === 'liquidez') {
          const valorMercado = liquidezPessoa(ultimoCapital, bem.pessoa);
          const dividas = bem.dividas_vinculadas || 0;
          // Preenche do mês seguinte ao último histórico até o mês corrente
          let cursor = ultimo ? nextMonthKey(ultimo.mes_referencia) : (bem.mes_referencia || mesAtual);
          while (cursor && cursor <= mesAtual) {
            toCreate.push({
              empresa_id: bem.empresa_id || empresaId || undefined,
              bem_id: bem.id, pessoa: bem.pessoa, tipo: bem.tipo, bem_nome: bem.nome,
              mes_referencia: cursor, valor_mercado: valorMercado,
              dividas_vinculadas: dividas, valor_liquido: valorMercado - dividas, origem: 'liquidez',
            });
            cursor = nextMonthKey(cursor);
          }
        } else {
          const base = ultimo || { valor_mercado: bem.valor_mercado, dividas_vinculadas: bem.dividas_vinculadas, valor_liquido: bem.valor_liquido };
          let cursor = ultimo ? nextMonthKey(ultimo.mes_referencia) : bem.mes_referencia;
          while (cursor && cursor <= mesAtual) {
            toCreate.push({
              empresa_id: bem.empresa_id || empresaId || undefined,
              bem_id: bem.id, pessoa: bem.pessoa, tipo: bem.tipo, bem_nome: bem.nome,
              mes_referencia: cursor, valor_mercado: base.valor_mercado || 0,
              dividas_vinculadas: base.dividas_vinculadas || 0,
              valor_liquido: base.valor_liquido || 0, origem: 'apuracao',
            });
            cursor = nextMonthKey(cursor);
          }
        }
      });

      if (toCreate.length === 0) {
        toast({ description: 'Nenhum registro a apurar. Tudo já está atualizado.' });
      } else {
        await base44.entities.HistoricoBem.bulkCreate(toCreate);
        const updates = ativos
          .filter((b) => b.tipo !== 'liquidez' && b.mes_referencia !== mesAtual)
          .map((b) => ({ id: b.id, mes_referencia: mesAtual }));
        if (updates.length) await base44.entities.BemPatrimonial.bulkUpdate(updates);
        toast({ description: `Apuração mensal concluída: ${toCreate.length} registros criados.` });
        await carregar();
      }
    } catch (e) {
      console.error(e);
      toast({ variant: 'destructive', description: 'Erro na apuração: ' + (e.message || e) });
    } finally {
      setApurando(false);
    }
  };

  const handleExcluir = async () => {
    if (!bemExcluir) return;
    setExcluindo(true);
    try {
      // Exclui históricos vinculados e o bem
      const histDoBem = historicos.filter((h) => h.bem_id === bemExcluir.id);
      if (histDoBem.length) {
        await base44.entities.HistoricoBem.deleteMany({ bem_id: bemExcluir.id });
      }
      await base44.entities.BemPatrimonial.delete(bemExcluir.id);
      toast({ description: 'Bem excluído com sucesso.' });
      setBemExcluir(null);
      await carregar();
    } catch (e) {
      console.error(e);
      toast({ variant: 'destructive', description: 'Erro ao excluir: ' + (e.message || e) });
    } finally {
      setExcluindo(false);
    }
  };

  if (!podeGerenciar) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-20">
        <Landmark className="w-12 h-12 text-amber-500 mb-3" />
        <h2 className="text-xl font-semibold text-slate-800">Acesso restrito</h2>
        <p className="text-slate-500 mt-1 max-w-md">A Gestão Patrimonial é restrita ao gestor da empresa.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/gestao-capital')}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
            title="Voltar para Gestão Financeira"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-xl bg-[#1B3A5C] flex items-center justify-center">
            <Landmark className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Gestão Patrimonial</h1>
            <p className="text-slate-500 text-sm">Painel Demonstrativo - Patrimônio Líquido</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Button onClick={() => setOcultar((v) => !v)} variant="outline" size="sm" className="border-slate-300 text-slate-500">
            {ocultar ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
            {ocultar ? 'Mostrar' : 'Ocultar'}
          </Button>
          <Button onClick={handleApuracao} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white" disabled={apurando}>
            {apurando ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <CalendarClock className="w-4 h-4 mr-1" />}
            Apuração Mensal
          </Button>
          <Button onClick={() => { setEditBem(null); setFormOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Incluir Bem
          </Button>
        </div>
      </div>

      {/* Totais por pessoa */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-[#1B3A5C] to-[#2a5380] rounded-xl p-5 text-white">
          <p className="text-white/70 text-sm">Patrimônio - Pessoa Física</p>
          <p className="text-2xl font-bold mt-1">{money(totais.fisica)}</p>
        </div>
        <div className="bg-gradient-to-br from-[#E07B39] to-[#c96a2e] rounded-xl p-5 text-white">
          <p className="text-white/80 text-sm">Patrimônio - Pessoa Jurídica</p>
          <p className="text-2xl font-bold mt-1">{money(totais.juridica)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-slate-500 text-sm">Patrimônio Líquido Total</p>
          <p className="text-2xl font-bold mt-1 text-slate-800">{money(totais.fisica + totais.juridica)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Física + Jurídica</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="w-48">
          <Select value={pessoaFiltro} onValueChange={setPessoaFiltro}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as pessoas</SelectItem>
              <SelectItem value="fisica">Pessoa Física</SelectItem>
              <SelectItem value="juridica">Pessoa Jurídica</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Período:</span>
          <div className="w-44">
            <Select value={String(periodo)} onValueChange={(v) => setPeriodo(Number(v))}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PERIODOS.map((p) => (
                  <SelectItem key={p.value} value={String(p.value)}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Lista de bens (cards) */}
          <div className="space-y-6">
            {TIPOS_ORDEM.map((tipo) => {
              const lista = bensPorTipo[tipo] || [];
              if (lista.length === 0) return null;
              const totalTipo = lista.reduce((s, b) => s + (b.valor_liquido || 0), 0);
              return (
                <div key={tipo} className="bg-slate-50/60 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700">
                      Bens {TIPO_LABELS[tipo]}s
                      {tipo === 'liquidez' && <span className="text-xs font-normal text-slate-400 ml-2">(origem: Gestão Financeira e Contratos)</span>}
                      {tipo === 'imovel' && <span className="text-xs font-normal text-slate-400 ml-2">(origem: Estoque e manual)</span>}
                    </h3>
                    <span className="text-sm font-bold text-slate-800 tabular-nums">{money(totalTipo)}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {lista.map((bem) => (
                      <BemCard
                        key={bem.id}
                        bem={bem}
                        historicos={historicos}
                        ocultar={ocultar}
                        onEdit={(b) => { setEditBem(b); setFormOpen(true); }}
                        onDelete={(b) => setBemExcluir(b)}
                        onVender={(b) => { setBemVender(b); setVenderOpen(true); }}
                        podeGerenciar={podeGerenciar}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            {bensFiltrados.length === 0 && (
              <div className="text-center py-16">
                <Landmark className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">Nenhum bem cadastrado{pessoaFiltro !== 'todas' ? ` para ${PESSOA_LABELS[pessoaFiltro]}` : ''}.</p>
                <p className="text-slate-400 text-xs mt-1">Clique em "Incluir Bem" para começar.</p>
              </div>
            )}
          </div>

          {/* Tabelas-matriz (PF/PJ) por mês */}
          <BensMatrixTable bens={bensParaMatriz} historicos={historicos} meses={meses} ocultar={ocultar} />

          {/* Gráfico de evolução de todos os bens (mesmo período das tabelas) */}
          <EvolucaoTodosBensChart bens={bensParaMatriz} historicos={historicos} meses={meses} ocultar={ocultar} />
        </div>
      )}

      <BemPatrimonialFormDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditBem(null); }}
        onSaved={carregar}
        empresaId={empresaId}
        editBem={editBem}
        capitais={capitais}
      />

      <VenderBemDialog
        open={venderOpen}
        onOpenChange={(v) => { setVenderOpen(v); if (!v) setBemVender(null); }}
        onSaved={carregar}
        bem={bemVender}
        empresaId={empresaId}
      />

      <AlertDialog open={!!bemExcluir} onOpenChange={(v) => { if (!v) setBemExcluir(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir bem</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o bem "{bemExcluir?.nome}"? Esta ação removerá também todo o
              histórico de evolução vinculado e não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleExcluir(); }}
              disabled={excluindo}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {excluindo ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}