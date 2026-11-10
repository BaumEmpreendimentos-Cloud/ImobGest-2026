import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Calendar, AlertTriangle, Users, User, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { toMonthKey, monthLabel } from '@/lib/fluxoCaixa';
import { buildWhatsAppUrl, aplicarTemplate, MENSAGEM_PADRAO } from '@/lib/whatsapp';
import MonthPicker from '@/components/fluxoCaixa/MonthPicker';
import AgendaItemRow from '@/components/agenda/AgendaItemRow';
import EventoFormDialog from '@/components/agenda/EventoFormDialog';
import ResolverEventoDialog from '@/components/agenda/ResolverEventoDialog';
import AlertasAgendaPanel from '@/components/agenda/AlertasAgendaPanel';
import EventoDetailDialog from '@/components/agenda/EventoDetailDialog';
import PrintButton from '@/components/PrintButton';
import { useAuth } from '@/lib/AuthContext';

export default function Agenda() {
  const { user } = useAuth();
  const contentRef = useRef(null);

  const [eventos, setEventos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [whatsConfig, setWhatsConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailEvento, setDetailEvento] = useState(null);
  const [resolverItem, setResolverItem] = useState(null);

  const [filter, setFilter] = useState('pendente');
  const [selectedMonth, setSelectedMonth] = useState(toMonthKey(new Date()));
  const [escopo, setEscopo] = useState('minha');
  const [responsavelFilter, setResponsavelFilter] = useState('all');

  const isGestor = user?.role === 'gestor' || user?.role === 'admin';
  const nowTs = Date.now();

  const loadData = async () => {
    setLoading(true);
    try {
      const [evts, lans, parcs, emps, fors] = await Promise.all([
        base44.entities.Evento.list('-created_date', 500),
        base44.entities.LancamentoFinanceiro.list('-created_date', 5000),
        base44.entities.Parcela.list('-created_date', 5000),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Fornecedor.list('-created_date', 200),
      ]);
      setEventos(evts);
      setLancamentos(lans);
      setParcelas(parcs);
      setEmpreendimentos(emps);
      setFornecedores(fors);
    } catch (e) {
      console.error(e);
    }
    try {
      const res = await base44.functions.invoke('listar-usuarios-empresa', {});
      const todos = res?.data?.users || [];
      // Gestor/usuário só enxerga pessoas vinculadas à própria empresa
      const doEscopo = !user || user.role === 'admin'
        ? todos
        : todos.filter((u) => u.empresa_id && u.empresa_id === user.empresa_id);
      setUsuarios(doEscopo);
    } catch (e) {
      console.error(e);
    }
    try {
      const cfgs = await base44.entities.ConfigWhatsApp.list('-created_date', 1);
      setWhatsConfig(cfgs[0] || null);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user?.id]);

  const allItems = useMemo(() => {
    const result = [];

    eventos.forEach((e) => {
      result.push({
        id: `evt-${e.id}`,
        source: 'evento',
        titulo: e.titulo,
        descricao: e.descricao,
        tipo: e.tipo,
        data: e.data_hora,
        valor: null,
        valorTipo: null,
        empreendimento_id: e.empreendimento_id,
        fornecedor_id: e.fornecedor_id,
        status: e.status,
        prioridade: e.prioridade,
        responsavel_id: e.responsavel_id || '',
        responsavel_nome: e.responsavel_nome || '',
        resolucao: e.resolucao || '',
        reagendado_de: e.reagendado_de || '',
        raw: e,
      });
    });

    lancamentos.forEach((l) => {
      if (l.status !== 'pendente') return;
      const dataRef = l.data_vencimento || l.data_prevista_pagamento;
      if (!dataRef) return;
      result.push({
        id: `lan-${l.id}`,
        source: 'lancamento',
        titulo: l.descricao || l.categoria || 'Lançamento',
        descricao: l.categoria,
        tipo: l.tipo,
        data: dataRef,
        valor: l.valor,
        valorTipo: l.tipo,
        empreendimento_id: l.empreendimento_id,
        fornecedor_id: l.fornecedor_id,
        status: l.status,
        prioridade: 'media',
        responsavel_id: '',
        responsavel_nome: '',
        resolucao: '',
        reagendado_de: '',
        raw: l,
      });
    });

    parcelas.forEach((p) => {
      if (p.status !== 'pendente') return;
      if (!p.data_vencimento) return;
      result.push({
        id: `par-${p.id}`,
        source: 'parcela',
        titulo: `Parcela ${p.numero_parcela}`,
        descricao: '',
        tipo: 'receita',
        data: p.data_vencimento,
        valor: p.valor_atualizado || p.valor_original,
        valorTipo: 'receita',
        empreendimento_id: p.empreendimento_id,
        fornecedor_id: null,
        status: p.status,
        prioridade: 'media',
        responsavel_id: '',
        responsavel_nome: '',
        resolucao: '',
        reagendado_de: '',
        raw: p,
      });
    });

    return result;
  }, [eventos, lancamentos, parcelas]);

  const byEscopo = useMemo(() => {
    return allItems.filter((e) => {
      if (responsavelFilter !== 'all' && e.source === 'evento' && e.responsavel_id !== responsavelFilter) return false;
      if (escopo === 'minha' && e.source === 'evento' && e.responsavel_id && e.responsavel_id !== user?.id) return false;
      return true;
    });
  }, [allItems, escopo, responsavelFilter, user?.id]);

  const isLate = (e) => e.status === 'pendente' && e.data && new Date(e.data).getTime() < nowTs;

  const atrasadosTotal = useMemo(() => byEscopo.filter(isLate).length, [byEscopo, nowTs]);

  const filtered = useMemo(() => {
    return byEscopo
      .filter((e) => {
        if (!e.data) return false;
        // Atrasados: lista todos os compromissos vencidos, independente do mês selecionado
        if (filter === 'atrasado') return isLate(e);
        if (toMonthKey(new Date(e.data)) !== selectedMonth) return false;
        if (filter === 'pendente') return e.status === 'pendente';
        if (filter === 'concluido') return e.status === 'concluido';
        return true;
      })
      .sort((a, b) => new Date(a.data) - new Date(b.data));
  }, [byEscopo, selectedMonth, filter, nowTs]);

  const summary = useMemo(() => {
    let receitas = 0, despesas = 0;
    filtered.forEach((e) => {
      if (e.valor == null) return;
      if (e.valorTipo === 'receita') receitas += e.valor;
      else if (e.valorTipo === 'despesa') despesas += e.valor;
    });
    return { receitas, despesas };
  }, [filtered]);

  const empName = (eid) => empreendimentos.find((e) => e.id === eid)?.nome || '';
  const fornName = (fid) => fornecedores.find((f) => f.id === fid)?.nome || '';

  const handleDelete = async (id) => {
    if (!confirm('Excluir este compromisso?')) return;
    try {
      await base44.entities.Evento.delete(id);
      loadData();
    } catch (e) {
      alert('Erro ao excluir: ' + (e.message || ''));
    }
  };

  const toggleConcluido = async (evento) => {
    const newStatus = evento.status === 'concluido' ? 'pendente' : 'concluido';
    setEventos((prev) => prev.map((e) => (e.id === evento.id ? { ...e, status: newStatus } : e)));
    try {
      const payload = { status: newStatus };
      if (newStatus === 'concluido') {
        payload.resolucao = 'tarefa_concluida';
        payload.data_resolucao = new Date().toISOString();
        payload.resolvido_por = user?.full_name || user?.email || '';
      }
      await base44.entities.Evento.update(evento.id, payload);
    } catch (err) {
      setEventos((prev) => prev.map((e) => (e.id === evento.id ? { ...e, status: evento.status } : e)));
      alert('Erro ao atualizar compromisso.');
    }
  };

  const whatsappHabilitado = !!(whatsConfig?.ativo && whatsConfig?.numero);

  const enviarWhatsApp = (item) => {
    const projeto = empName(item.empreendimento_id);
    const mensagem = aplicarTemplate(whatsConfig.mensagem_lembrete || MENSAGEM_PADRAO, {
      titulo: item.titulo,
      data: formatDateTime(item.data),
      projeto: projeto ? ` — ${projeto}` : '',
    });
    window.open(buildWhatsAppUrl(whatsConfig.numero, mensagem), '_blank', 'noopener');
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Agenda</h1>
          <p className="text-slate-500 text-sm mt-1">Compromissos, alertas, vencimentos e resoluções</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Agenda" subtitle={monthLabel(selectedMonth)} />
          <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Evento
          </Button>
        </div>
      </div>

      <AlertasAgendaPanel />

      {atrasadosTotal > 0 && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-700">
              {atrasadosTotal} compromisso{atrasadosTotal > 1 ? 's' : ''} atrasado{atrasadosTotal > 1 ? 's' : ''} sem resolução
            </p>
            <p className="text-xs text-red-600">Use "Resolver" para confirmar, concluir ou reagendar.</p>
          </div>
          <Button size="sm" variant="outline" className="border-red-300 text-red-700 hover:bg-red-100" onClick={() => setFilter('atrasado')}>
            Ver atrasados
          </Button>
        </div>
      )}

      <div className="flex items-end gap-4 mb-4 flex-wrap">
        <div>
          <Label className="text-xs">Mês</Label>
          <MonthPicker value={selectedMonth} onChange={setSelectedMonth} className="w-44" />
        </div>

        {isGestor && (
          <div>
            <Label className="text-xs">Escopo</Label>
            <div className="flex gap-1">
              <button
                onClick={() => setEscopo('minha')}
                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${escopo === 'minha' ? 'bg-[#1B3A5C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <User className="w-3.5 h-3.5" /> Minha
              </button>
              <button
                onClick={() => setEscopo('equipe')}
                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${escopo === 'equipe' ? 'bg-[#1B3A5C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <Users className="w-3.5 h-3.5" /> Equipe
              </button>
            </div>
          </div>
        )}

        {isGestor && escopo === 'equipe' && (
          <div>
            <Label className="text-xs">Responsável</Label>
            <Select value={responsavelFilter} onValueChange={setResponsavelFilter}>
              <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {usuarios.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {[
          { v: 'pendente', label: 'Pendentes' },
          { v: 'atrasado', label: 'Atrasados' },
          { v: 'concluido', label: 'Concluídos' },
          { v: 'all', label: 'Todos' },
        ].map((f) => (
          <button
            key={f.v}
            onClick={() => setFilter(f.v)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f.v ? 'bg-[#1B3A5C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Receitas a vencer — {monthLabel(selectedMonth)}</p></div>
          <p className="text-xl font-bold text-green-600">{formatCurrency(summary.receitas)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Despesas a vencer — {monthLabel(selectedMonth)}</p></div>
          <p className="text-xl font-bold text-red-600">{formatCurrency(summary.despesas)}</p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum compromisso para os filtros selecionados.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <AgendaItemRow
              key={item.id}
              item={item}
              empName={empName}
              fornName={fornName}
              onOpen={(ev) => { setDetailEvento(ev); setDetailOpen(true); }}
              onEdit={(ev) => { setEditing(ev); setFormOpen(true); }}
              onDelete={handleDelete}
              onResolve={setResolverItem}
              onToggle={toggleConcluido}
              onWhatsApp={whatsappHabilitado ? enviarWhatsApp : null}
            />
          ))}
        </div>
      )}

      <EventoFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        evento={editing}
        empreendimentos={empreendimentos}
        usuarios={usuarios}
        user={user}
        onSaved={loadData}
      />

      <ResolverEventoDialog
        open={!!resolverItem}
        onOpenChange={(v) => { if (!v) setResolverItem(null); }}
        item={resolverItem}
        user={user}
        onResolved={loadData}
      />

      <EventoDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        evento={detailEvento}
        onSaved={() => { setDetailOpen(false); loadData(); }}
      />
    </div>
  );
}