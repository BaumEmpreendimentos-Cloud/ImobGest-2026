import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ArrowRightLeft, Package, Boxes, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/format';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import TransferenciaInsumosDialog from '@/components/financeiro/TransferenciaInsumosDialog';
import PrintButton from '@/components/PrintButton';
import { ESTOQUE_ID } from '@/lib/estoqueConstants';

export default function EstoqueMateriais() {
  const contentRef = useRef(null);
  const [lancamentos, setLancamentos] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [lans, dets, fases, emps] = await Promise.all([
        base44.entities.LancamentoFinanceiro.filter({ empreendimento_id: ESTOQUE_ID }),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
        base44.entities.FaseObra.filter({ ativa: true }),
        base44.entities.Empreendimento.list('-created_date', 100),
      ]);
      setLancamentos(lans || []);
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
    const map = {};
    (lancamentos || []).forEach((l) => {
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
        };
      }
      const qtd = Number(l.quantidade) || 0;
      if (l.tipo === 'despesa') {
        map[key].entradas += qtd;
        // Mantém o último valor unitário de entrada
        const dataRef = l.data_pagamento || l.data_vencimento || '';
        if (dataRef && dataRef >= map[key].ultima_data) {
          map[key].ultima_data = dataRef;
          if (l.valor_unitario) map[key].valor_unitario = Number(l.valor_unitario) || 0;
        }
      } else if (l.tipo === 'receita') {
        map[key].saidas += qtd;
      }
    });
    // Calcula saldo e valor total
    return Object.values(map).map(item => ({
      ...item,
      saldo: item.entradas - item.saidas,
      valor_total: (item.entradas - item.saidas) * item.valor_unitario,
    })).filter(item => item.detalhamento_id); // Só mostra itens com insumo vinculado
  }, [lancamentos, detalhamentos]);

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
          <Link to="/financeiro?novo=1&projeto=estoque">
            <Button className="bg-[#1B3A5C] hover:bg-[#152d47] text-white">
              <Plus className="w-4 h-4 mr-1" /> Novo Lançamento
            </Button>
          </Link>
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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((item) => (
                <tr key={item.detalhamento_id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-700">{item.detalhamento_nome}</td>
                  <td className="px-4 py-2.5 text-slate-500 hidden md:table-cell">{item.fase_obra_nome || '—'}</td>
                  <td className="px-4 py-2.5 text-right text-green-600">{item.entradas.toLocaleString('pt-BR')}</td>
                  <td className="px-4 py-2.5 text-right text-red-600">{item.saidas.toLocaleString('pt-BR')}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{item.saldo.toLocaleString('pt-BR')}</td>
                  <td className="px-4 py-2.5 text-right text-slate-500 hidden md:table-cell">{item.valor_unitario ? formatCurrency(item.valor_unitario) : '—'}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#1B3A5C]">{formatCurrency(item.valor_total)}</td>
                </tr>
              ))}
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
    </div>
  );
}