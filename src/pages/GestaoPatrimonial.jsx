import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, CalendarClock, Eye, EyeOff, Loader2, Landmark } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';
import {
  currentMonthKey, nextMonthKey, monthLabel, liquidezPessoa, TIPO_LABELS, PESSOA_LABELS,
} from '@/lib/patrimonial';
import BemPatrimonialFormDialog from '@/components/patrimonial/BemPatrimonialFormDialog';
import BemCard from '@/components/patrimonial/BemCard';

const TIPOS_ORDEM = ['imovel', 'movel', 'liquidez'];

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

  const carregar = async () => {
    setLoading(true);
    try {
      const [bs, hs, caps] = await Promise.all([
        base44.entities.BemPatrimonial.list('-updated_date', 500),
        base44.entities.HistoricoBem.list('-mes_referencia', 5000),
        base44.entities.CapitalReal.list('-data_referencia', 500),
      ]);
      setBens(bs || []);
      setHistoricos(hs || []);
      setCapitais(caps || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); }, []);

  const ultimoCapital = capitais[0] || null;

  const bensFiltrados = useMemo(() => {
    let list = bens.filter((b) => b.ativo !== false);
    if (pessoaFiltro !== 'todas') list = list.filter((b) => b.pessoa === pessoaFiltro);
    return list;
  }, [bens, pessoaFiltro]);

  const bensPorTipo = useMemo(() => {
    const map = {};
    TIPOS_ORDEM.forEach((t) => { map[t] = []; });
    bensFiltrados.forEach((b) => {
      if (map[b.tipo]) map[b.tipo].push(b);
    });
    return map;
  }, [bensFiltrados]);

  // Totais por pessoa (para o painel)
  const totais = useMemo(() => {
    const acc = { fisica: 0, juridica: 0 };
    bens.filter((b) => b.ativo !== false).forEach((b) => {
      acc[b.pessoa] = (acc[b.pessoa] || 0) + (b.valor_liquido || 0);
    });
    return acc;
  }, [bens]);

  const money = (v) => (ocultar ? '••••••' : formatCurrency(v || 0));

  // Apuração mensal: replica valores mês a mês até o mês corrente
  const handleApuracao = async () => {
    setApurando(true);
    try {
      const mesAtual = currentMonthKey();
      const ativos = bens.filter((b) => b.ativo !== false);
      const toCreate = [];

      ativos.forEach((bem) => {
        const histDoBem = historicos
          .filter((h) => h.bem_id === bem.id)
          .sort((a, b) => (a.mes_referencia || '').localeCompare(b.mes_referencia || ''));
        const ultimo = histDoBem[histDoBem.length - 1];

        if (bem.tipo === 'liquidez') {
          // Liquidez: usa o valor atual da Gestão de Capital para o mês corrente
          const valorMercado = liquidezPessoa(ultimoCapital, bem.pessoa);
          const dividas = bem.dividas_vinculadas || 0;
          toCreate.push({
            empresa_id: bem.empresa_id || empresaId || undefined,
            bem_id: bem.id, pessoa: bem.pessoa, tipo: bem.tipo, bem_nome: bem.nome,
            mes_referencia: mesAtual, valor_mercado: valorMercado,
            dividas_vinculadas: dividas, valor_liquido: valorMercado - dividas, origem: 'liquidez',
          });
        } else {
          // Móvel/Imóvel: replica o último valor até o mês corrente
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
        // Atualiza mes_referencia dos bens móveis/imóveis para o mês corrente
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
            title="Voltar para Gestão de Capital"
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

      {/* Filtro */}
      <div className="flex items-center justify-between mb-4">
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
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
        </div>
      ) : (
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
                    {tipo === 'liquidez' && <span className="text-xs font-normal text-slate-400 ml-2">(origem: Gestão de Capital)</span>}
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
      )}

      <BemPatrimonialFormDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditBem(null); }}
        onSaved={carregar}
        empresaId={empresaId}
        editBem={editBem}
        capitais={capitais}
      />
    </div>
  );
}