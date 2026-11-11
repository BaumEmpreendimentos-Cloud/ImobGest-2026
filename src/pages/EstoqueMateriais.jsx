import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ArrowRightLeft, Package, Boxes, Plus, ChevronRight, Trash2, Loader2, Wrench } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import AjusteEstoqueDialog from '@/components/estoque/AjusteEstoqueDialog';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/format';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import TransferenciaInsumosDialog from '@/components/financeiro/TransferenciaInsumosDialog';
import PrintButton from '@/components/PrintButton';
import { ESTOQUE_ID } from '@/lib/estoqueConstants';
import { deleteTransferencia } from '@/lib/transferencia';

export default function EstoqueMateriais() {
  const contentRef = useRef(null);
  const { user } = useAuth();
  const podeGerenciar = ['gestor', 'admin'].includes(user?.role);
  const [ajusteItem, setAjusteItem] = useState(null);
  const [lancamentos, setLancamentos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [deletingId, setDeletingId] = useState(null);
  const [deletandoMaterial, setDeletandoMaterial] = useState(null);

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeleteTransferencia = async (l) => {
    if (!window.confirm('Excluir esta transferência? Os lançamentos de origem e destino serão removidos.')) return;
    setDeletingId(l.id);
    try {
      await deleteTransferencia(l);
      await loadData();
    } catch (e) {
      console.error('Erro ao excluir transferência:', e);
      alert('Erro ao excluir a transferência.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteMaterial = async (item) => {
    const total = item.lancamentos.length;
    const ok = window.confirm(
      `Excluir o material "${item.detalhamento_nome}" do estoque?\n\n` +
      `${total} movimentação(ões) deste material serão removidas.` +
      (item.lancamentos.some(m => m._item_id) ? '\n\nObs.: as notas fiscais continuam disponíveis na tela de Lançamentos.' : '')
    );
    if (!ok) return;

    setDeletandoMaterial(item.detalhamento_id);
    try {
      const itemIds = [];
      const lancamentos = [];
      item.lancamentos.forEach((m) => {
        if (m._item_id) itemIds.push(m._item_id);
        else if (m._lanc_id) lancamentos.push({ ...m, id: m._lanc_id });
      });

      // Transferências: exclui o par origem/destino
      for (const l of lancamentos.filter((x) => x.categoria === 'transferencia')) {
        await deleteTransferencia(l);
      }
      const simples = lancamentos.filter((x) => x.categoria !== 'transferencia');
      if (simples.length) {
        await base44.entities.LancamentoFinanceiro.deleteMany({ id: { $in: simples.map((l) => l.id) } });
      }
      if (itemIds.length) {
        await base44.entities.ItemNota.deleteMany({ id: { $in: itemIds } });
      }
      await loadData();
    } catch (e) {
      console.error('Erro ao excluir material:', e);
      alert('Erro ao excluir o material.');
    } finally {
      setDeletandoMaterial(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [lans, itensNf, dets, fases, emps] = await Promise.all([
        base44.entities.LancamentoFinanceiro.filter({ empreendimento_id: ESTOQUE_ID }),
        base44.entities.ItemNota.filter({ empreendimento_id: ESTOQUE_ID }),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
        base44.entities.FaseObra.filter({ ativa: true }),
        base44.entities.Empreendimento.list('-created_date', 100),
      ]);
      setLancamentos(lans || []);
      setItensNota(itensNf || []);
      setDetalhamentos(dets || []);
      setFasesObra(filterFasesByEmpresa(fases || []));
      setEmpreendimentos(emps || []);
    } catch (e) {
      console.error('Erro ao carregar estoque:', e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  // Agrega lançamentos do estoque por insumo (detalhamento_id)
  const estoque = useMemo(() => {
    // Mapa de itens de nota por lancamento_id (NF-e importada)
    const itensByLanc = {};
    (itensNota || []).forEach((item) => {
      if (!item.lancamento_id) return;
      if (!itensByLanc[item.lancamento_id]) itensByLanc[item.lancamento_id] = [];
      itensByLanc[item.lancamento_id].push(item);
    });

    // Constrói lista plana de movimentações: lançamentos manuais/transferência +
    // expansão de NF-e (uma movimentação por item da nota)
    const movements = [];
    (lancamentos || []).forEach((l) => {
      const itens = itensByLanc[l.id];
      if (l.detalhamento_id) {
        // Lançamento manual ou transferência — usa o lançamento diretamente
        movements.push({ ...l, _lanc_id: l.id, _item_id: null });
      } else if (itens && itens.length > 0) {
        // NF-e importada — expande em uma movimentação por item
        itens.forEach((item) => {
          movements.push({
            id: `${l.id}__${item.id}`,
            _lanc_id: l.id,
            _item_id: item.id,
            tipo: l.tipo,
            detalhamento_id: item.detalhamento_id || '',
            detalhamento_nome: item.detalhamento_nome || '',
            fase_obra_id: item.fase_obra_id || '',
            fase_obra_nome: item.fase_obra_nome || '',
            quantidade: item.quantidade,
            valor_unitario: item.valor_unitario,
            valor: item.valor_total,
            data_pagamento: l.data_pagamento,
            data_vencimento: l.data_vencimento,
            descricao: l.descricao,
            numero_nota: l.numero_nota,
            categoria: l.categoria,
            transferencia_id: l.transferencia_id,
          });
        });
      }
      // Lançamentos sem insumo e sem itens (ex.: parcelas não-primárias de NF-e) são ignorados
    });

    const map = {};
    movements.forEach((l) => {
      const key = l.detalhamento_id || '_sem_insumo';
      if (!map[key]) {
        map[key] = {
          detalhamento_id: l.detalhamento_id || '',
          detalhamento_nome: l.detalhamento_nome || detalhamentos.find(d => d.id === l.detalhamento_id)?.nome || 'Sem insumo',
          fase_obra_id: l.fase_obra_id || '',
          fase_obra_nome: l.fase_obra_nome || '',
          entradas: 0,
          saidas: 0,
          valor_unitario: 0,
          ultima_data: '',
          lancamentos: [],
        };
      }
      const qtd = Number(l.quantidade) || 0;
      const vUnit = Number(l.valor_unitario) || 0;
      if (l.tipo === 'despesa') {
        map[key].entradas += qtd;
        const dataRef = l.data_pagamento || l.data_vencimento || '';
        if (dataRef && dataRef >= map[key].ultima_data) {
          map[key].ultima_data = dataRef;
          if (vUnit) map[key].valor_unitario = vUnit;
        }
      } else if (l.tipo === 'receita') {
        map[key].saidas += qtd;
      }
      map[key].lancamentos.push(l);
    });
    // Calcula saldo e valor total
    return Object.values(map).map(item => ({
      ...item,
      lancamentos: item.lancamentos.sort((a, b) => {
        const da = a.data_pagamento || a.data_vencimento || '';
        const db = b.data_pagamento || b.data_vencimento || '';
        return db.localeCompare(da);
      }),
      saldo: item.entradas - item.saidas,
      valor_total: (item.entradas - item.saidas) * item.valor_unitario,
    })).filter(item => item.detalhamento_id); // Só mostra itens com insumo vinculado
  }, [lancamentos, itensNota, detalhamentos]);

  const filtered = useMemo(() => {
    if (!busca.trim()) return estoque;
    const term = busca.toLowerCase();
    return estoque.filter(item =>
      (item.detalhamento_nome || '').toLowerCase().includes(term) ||
      (item.fase_obra_nome || '').toLowerCase().includes(term)
    );
  }, [estoque, busca]);

  const totais = useMemo(() => ({
    itens: filtered.length,
    entradas: filtered.reduce((s, i) => s + i.entradas, 0),
    saidas: filtered.reduce((s, i) => s + i.saidas, 0),
    saldo: filtered.reduce((s, i) => s + i.saldo, 0),
    valor: filtered.reduce((s, i) => s + i.valor_total, 0),
  }), [filtered]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div ref={contentRef} className="p-4 lg:p-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1B3A5C] flex items-center justify-center">
            <Boxes className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Estoque de Materiais</h1>
            <p className="text-slate-500 text-sm">Materiais em estoque e transferências entre projetos</p>
          </div>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Estoque de Materiais" />
          <Button asChild className="bg-[#1B3A5C] hover:bg-[#152d47] text-white">
            <Link to="/financeiro?novo=1&projeto=estoque">
              <Plus className="w-4 h-4 mr-1" /> Novo Lançamento
            </Link>
          </Button>
          <Button onClick={() => setTransferOpen(true)} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <ArrowRightLeft className="w-4 h-4 mr-1" /> Transferência de Insumos
          </Button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-400">Total de Insumos</p>
          <p className="text-xl font-bold text-slate-800">{totais.itens}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-400">Qtd. Entradas</p>
          <p className="text-xl font-bold text-green-600">{totais.entradas.toLocaleString('pt-BR')}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-400">Qtd. Saídas</p>
          <p className="text-xl font-bold text-red-600">{totais.saidas.toLocaleString('pt-BR')}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-400">Valor em Estoque</p>
          <p className="text-xl font-bold text-[#1B3A5C]">{formatCurrency(totais.valor)}</p>
        </div>
      </div>

      {/* Busca */}
      <div className="flex relative mb-4 max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por insumo ou etapa..."
          className="pl-9"
        />
      </div>

      {/* Tabela */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum material em estoque.</p>
          <p className="text-slate-400 text-xs mt-1">
            Inclua lançamentos selecionando "Estoque" como projeto na tela de Lançamentos, ou use a Transferência de Insumos.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Insumo</th>
                <th className="text-left px-4 py-2 hidden md:table-cell">Etapa</th>
                <th className="text-right px-4 py-2">Entradas</th>
                <th className="text-right px-4 py-2">Saídas</th>
                <th className="text-right px-4 py-2 font-semibold">Saldo</th>
                <th className="text-right px-4 py-2 hidden md:table-cell">Valor Unit.</th>
                <th className="text-right px-4 py-2 font-semibold">Valor Total</th>
                {podeGerenciar && <th className="text-center px-4 py-2 w-24">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((item) => {
                const isExpanded = expandedIds.has(item.detalhamento_id);
                return (
                  <React.Fragment key={item.detalhamento_id}>
                    <tr className="hover:bg-slate-50 cursor-pointer" onClick={() => toggleExpand(item.detalhamento_id)}>
                      <td className="px-4 py-2.5 font-medium text-slate-700">
                        <div className="flex items-center gap-2">
                          <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                          {item.detalhamento_nome}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 hidden md:table-cell">{item.fase_obra_nome || '—'}</td>
                      <td className="px-4 py-2.5 text-right text-green-600">{item.entradas.toLocaleString('pt-BR')}</td>
                      <td className="px-4 py-2.5 text-right text-red-600">{item.saidas.toLocaleString('pt-BR')}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{item.saldo.toLocaleString('pt-BR')}</td>
                      <td className="px-4 py-2.5 text-right text-slate-500 hidden md:table-cell">{item.valor_unitario ? formatCurrency(item.valor_unitario) : '—'}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#1B3A5C]">{formatCurrency(item.valor_total)}</td>
                      {podeGerenciar && (
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={(e) => { e.stopPropagation(); setAjusteItem(item); }}
                              className="inline-flex items-center text-[#E07B39] hover:text-[#c96a2e]"
                              title="Ajustar estoque"
                            >
                              <Wrench className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteMaterial(item); }}
                              disabled={deletandoMaterial === item.detalhamento_id}
                              className="inline-flex items-center text-red-400 hover:text-red-600 disabled:opacity-50"
                              title="Excluir material do estoque"
                            >
                              {deletandoMaterial === item.detalhamento_id
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={podeGerenciar ? 8 : 7} className="px-4 py-3 bg-slate-50/60">
                          <div className="space-y-2">
                            {item.lancamentos.map((l) => {
                              const isEntrada = l.tipo === 'despesa';
                              const obs = (l.descricao || '').split(' | Obs: ')[1] || '';
                              const data = l.data_pagamento || l.data_vencimento || '';
                              const dataFmt = data ? new Date(data + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
                              return (
                                <div key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs bg-white rounded-lg border border-slate-200 px-3 py-2">
                                  <span className="font-medium text-slate-600">{dataFmt}</span>
                                  <span className={`font-semibold ${isEntrada ? 'text-green-600' : 'text-red-600'}`}>
                                    {isEntrada ? 'Entrada' : 'Saída'}
                                  </span>
                                  <span className="text-slate-500">Qtd: {(Number(l.quantidade) || 0).toLocaleString('pt-BR')}</span>
                                  <span className="text-slate-500">Unit: {l.valor_unitario ? formatCurrency(l.valor_unitario) : '—'}</span>
                                  <span className="text-slate-700 font-medium">Total: {formatCurrency(l.valor)}</span>
                                  {obs && <span className="text-slate-500 italic w-full">Obs: {obs}</span>}
                                  {l.categoria === 'transferencia' && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleDeleteTransferencia(l); }}
                                      disabled={deletingId === l.id}
                                      className="ml-auto inline-flex items-center text-red-400 hover:text-red-600 disabled:opacity-50"
                                      title="Excluir transferência"
                                    >
                                      {deletingId === l.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TransferenciaInsumosDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        empreendimentos={empreendimentos}
        detalhamentos={detalhamentos}
        fasesObra={fasesObra}
        onSaved={loadData}
      />

      <AjusteEstoqueDialog
        open={!!ajusteItem}
        onOpenChange={(v) => { if (!v) setAjusteItem(null); }}
        item={ajusteItem}
        onSaved={loadData}
      />
    </div>
  );
}