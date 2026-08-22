import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, Calendar, Clock, MapPin, TrendingUp, TrendingDown } from 'lucide-react';
import { formatDateTime, formatCurrency, statusColors, statusLabels } from '@/lib/format';
import { toMonthKey, monthLabel } from '@/lib/fluxoCaixa';
import MonthPicker from '@/components/fluxoCaixa/MonthPicker';
import EventoDetailDialog from '@/components/agenda/EventoDetailDialog';
import PrintButton from '@/components/PrintButton';
import { getEmpresaId } from '@/lib/empresaContext';

const emptyForm = {
  titulo: '', descricao: '', tipo: 'outro', data_hora: '',
  empreendimento_id: '', prioridade: 'media', status: 'pendente'
};

const tipoIcons = {
  vencimento_parcela: Clock,
  vencimento_contrato: Clock,
  reuniao_obra: MapPin,
  vistoria: MapPin,
  compromisso_fornecedor: MapPin,
  outro: Calendar,
};

export default function Agenda() {
  const contentRef = useRef(null);
  const [items, setItems] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailEvento, setDetailEvento] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filterStatus, setFilterStatus] = useState('pendente');

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(toMonthKey(now));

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
      setItems(evts);
      setLancamentos(lans);
      setParcelas(parcs);
      setEmpreendimentos(emps);
      setFornecedores(fors);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    const dt = new Date();
    dt.setHours(dt.getHours() + 1);
    dt.setMinutes(0);
    setForm({ ...emptyForm, data_hora: dt.toISOString().slice(0, 16) });
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (item) => {
    const dt = item.data_hora ? new Date(item.data_hora).toISOString().slice(0, 16) : '';
    setForm({ ...emptyForm, ...item, data_hora: dt });
    setEditing(item);
    setDialogOpen(true);
  };
  const openDetail = (evento) => {
    setDetailEvento(evento);
    setDetailOpen(true);
  };

  const handleSave = async () => {
    try {
      const payload = { ...form, empresa_id: getEmpresaId() || undefined, data_hora: form.data_hora ? new Date(form.data_hora).toISOString() : null };
      if (editing) await base44.entities.Evento.update(editing.id, payload);
      else await base44.entities.Evento.create(payload);
      setDialogOpen(false);
      loadData();
    } catch (e) {
      alert('Erro ao salvar evento: ' + (e.message || ''));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este evento?')) return;
    await base44.entities.Evento.delete(id);
    loadData();
  };

  const toggleConcluido = async (evento) => {
    const newStatus = evento.status === 'concluido' ? 'pendente' : 'concluido';
    setItems(prev => prev.map(e => e.id === evento.id ? { ...e, status: newStatus } : e));
    try {
      await base44.entities.Evento.update(evento.id, { status: newStatus });
    } catch (err) {
      setItems(prev => prev.map(e => e.id === evento.id ? { ...e, status: evento.status } : e));
      alert('Erro ao atualizar evento.');
    }
  };

  const allItems = useMemo(() => {
    const result = [];
    items.forEach(e => {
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
        raw: e,
      });
    });
    lancamentos.forEach(l => {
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
        raw: l,
      });
    });
    parcelas.forEach(p => {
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
        raw: p,
      });
    });
    return result;
  }, [items, lancamentos, parcelas]);

  const filtered = useMemo(() => {
    return allItems
      .filter(e => {
        if (!e.data) return false;
        const itemMonth = toMonthKey(new Date(e.data));
        if (itemMonth !== selectedMonth) return false;
        if (filterStatus === 'all') return true;
        if (filterStatus === 'pendente') return e.status === 'pendente';
        if (filterStatus === 'concluido') return e.status === 'concluido';
        return true;
      })
      .sort((a, b) => new Date(a.data) - new Date(b.data));
  }, [allItems, selectedMonth, filterStatus]);

  const summary = useMemo(() => {
    let receitas = 0, despesas = 0;
    filtered.forEach(e => {
      if (e.valor == null) return;
      if (e.valorTipo === 'receita') receitas += e.valor;
      else if (e.valorTipo === 'despesa') despesas += e.valor;
    });
    return { receitas, despesas };
  }, [filtered]);

  const empName = (eid) => empreendimentos.find(e => e.id === eid)?.nome || '';
  const fornName = (fid) => fornecedores.find(f => f.id === fid)?.nome || '';

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Agenda</h1>
          <p className="text-slate-500 text-sm mt-1">Compromissos, vencimentos, receitas e despesas a vencer</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Agenda" subtitle={monthLabel(selectedMonth)} />
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Evento
          </Button>
        </div>
      </div>

      <div className="flex items-end gap-4 mb-4 flex-wrap">
        <div>
          <Label className="text-xs">Mês</Label>
          <MonthPicker value={selectedMonth} onChange={setSelectedMonth} className="w-44" />
        </div>
        <div className="flex gap-2">
          {[
            { v: 'pendente', label: 'Pendentes' },
            { v: 'concluido', label: 'Concluídos' },
            { v: 'all', label: 'Todos' },
          ].map(f => (
            <button key={f.v} onClick={() => setFilterStatus(f.v)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filterStatus === f.v ? 'bg-[#1B3A5C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {f.label}
            </button>
          ))}
        </div>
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
          <p className="text-slate-400">Nenhum compromisso ou vencimento para {monthLabel(selectedMonth)}.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(item => {
            const isEvento = item.source === 'evento';
            const Icon = isEvento ? (tipoIcons[item.tipo] || Calendar) : (item.valorTipo === 'receita' ? TrendingUp : TrendingDown);
            const dt = item.data ? new Date(item.data) : null;
            const isPast = dt && dt < now && item.status === 'pendente';
            const isToday = dt && dt.toDateString() === now.toDateString();
            const iconColor = !isEvento ? (item.valorTipo === 'receita' ? 'text-green-500' : 'text-red-500') : (isPast ? 'text-red-500' : 'text-slate-500');
            return (
              <div key={item.id} className={`bg-white rounded-xl border p-4 flex items-start gap-4 hover:shadow-md transition-shadow ${isPast ? 'border-red-200' : ''} ${item.status === 'concluido' ? 'opacity-60' : ''}`}>
                {isEvento && (
                  <button onClick={() => toggleConcluido(item.raw)} className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${item.status === 'concluido' ? 'bg-green-500 border-green-500' : 'border-slate-300 hover:border-[#E07B39]'}`}>
                    {item.status === 'concluido' && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                  </button>
                )}
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isPast ? 'bg-red-50' : 'bg-slate-50'}`}>
                  <Icon className={`w-4 h-4 ${iconColor}`} />
                </div>
                <div
                  className={`flex-1 min-w-0 ${isEvento ? 'cursor-pointer' : ''}`}
                  onClick={isEvento ? () => openDetail(item.raw) : undefined}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`font-medium text-slate-800 ${item.status === 'concluido' ? 'line-through' : ''}`}>{item.titulo}</p>
                    {isEvento && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[item.prioridade] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                        {item.prioridade === 'alta' ? 'Alta' : item.prioridade === 'media' ? 'Média' : 'Baixa'}
                      </span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${item.valorTipo === 'receita' ? 'bg-green-100 text-green-700' : item.valorTipo === 'despesa' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
                      {isEvento ? (statusLabels[item.tipo] || 'Outro') : (item.valorTipo === 'receita' ? 'Receita' : 'Despesa')}
                    </span>
                    {!isEvento && item.descricao && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">{item.descricao}</span>
                    )}
                  </div>
                  {isEvento && item.descricao && <p className="text-sm text-slate-500 mt-0.5">{item.descricao}</p>}
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                    {dt && (
                      <span className={`flex items-center gap-1 ${isPast ? 'text-red-500 font-medium' : isToday ? 'text-[#E07B39] font-medium' : ''}`}>
                        <Clock className="w-3 h-3" /> {formatDateTime(item.data)}
                      </span>
                    )}
                    {empName(item.empreendimento_id) && <span>{empName(item.empreendimento_id)}</span>}
                    {fornName(item.fornecedor_id) && <span>Fornecedor: {fornName(item.fornecedor_id)}</span>}
                  </div>
                </div>
                {item.valor != null && (
                  <div className="text-right flex-shrink-0 min-w-[100px]">
                    <p className={`font-bold ${item.valorTipo === 'receita' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(item.valor)}</p>
                    <p className="text-[10px] text-slate-400">{item.valorTipo === 'receita' ? 'A receber' : 'A pagar'}</p>
                  </div>
                )}
                {isEvento && (
                  <div className="flex gap-1 flex-shrink-0">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); openEdit(item.raw); }}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleDelete(item.raw.id); }}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Editar Evento' : 'Novo Evento'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Título <span className="text-red-500">*</span></Label><Input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} /></div>
            <div>
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={v => setForm(f => ({ ...f, tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vencimento_parcela">Vencimento de Parcela</SelectItem>
                  <SelectItem value="vencimento_contrato">Vencimento de Contrato</SelectItem>
                  <SelectItem value="reuniao_obra">Reunião de Obra</SelectItem>
                  <SelectItem value="vistoria">Vistoria</SelectItem>
                  <SelectItem value="compromisso_fornecedor">Compromisso com Fornecedor</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Data e Hora <span className="text-red-500">*</span></Label><Input type="datetime-local" value={form.data_hora} onChange={e => setForm(f => ({ ...f, data_hora: e.target.value }))} /></div>
            <div>
              <Label>Projeto</Label>
              <Select value={form.empreendimento_id} onValueChange={v => setForm(f => ({ ...f, empreendimento_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{[...empreendimentos].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')).map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prioridade</Label>
              <Select value={form.prioridade} onValueChange={v => setForm(f => ({ ...f, prioridade: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="baixa">Baixa</SelectItem>
                  <SelectItem value="media">Média</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>Descrição</Label><Textarea rows={2} value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EventoDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        evento={detailEvento}
        onSaved={() => { setDetailOpen(false); loadData(); }}
      />
    </div>
  );
}