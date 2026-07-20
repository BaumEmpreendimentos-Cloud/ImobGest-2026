import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, Calendar, Clock, MapPin } from 'lucide-react';
import { formatDateTime, statusColors, statusLabels } from '@/lib/format';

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
  const [items, setItems] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filterStatus, setFilterStatus] = useState('pendente');

  const loadData = async () => {
    setLoading(true);
    try {
      const [evts, emps, fors] = await Promise.all([
        base44.entities.Evento.list('-created_date', 500),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Fornecedor.list('-created_date', 200),
      ]);
      setItems(evts);
      setEmpreendimentos(emps);
      setFornecedores(fors);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1);
    now.setMinutes(0);
    setForm({ ...emptyForm, data_hora: now.toISOString().slice(0, 16) });
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (item) => {
    const dt = item.data_hora ? new Date(item.data_hora).toISOString().slice(0, 16) : '';
    setForm({ ...emptyForm, ...item, data_hora: dt });
    setEditing(item);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, data_hora: form.data_hora ? new Date(form.data_hora).toISOString() : null };
    if (editing) await base44.entities.Evento.update(editing.id, payload);
    else await base44.entities.Evento.create(payload);
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este evento?')) return;
    await base44.entities.Evento.delete(id);
    loadData();
  };

  const toggleConcluido = async (item) => {
    const newStatus = item.status === 'concluido' ? 'pendente' : 'concluido';
    setItems(prev => prev.map(e => e.id === item.id ? { ...e, status: newStatus } : e));
    try {
      await base44.entities.Evento.update(item.id, { status: newStatus });
    } catch (err) {
      setItems(prev => prev.map(e => e.id === item.id ? { ...e, status: item.status } : e));
      alert('Erro ao atualizar evento.');
    }
  };

  const filtered = items
    .filter(e => filterStatus === 'all' || e.status === filterStatus)
    .sort((a, b) => new Date(a.data_hora || 0) - new Date(b.data_hora || 0));

  const now = new Date();

  const empName = (eid) => empreendimentos.find(e => e.id === eid)?.nome || '';
  const fornName = (fid) => fornecedores.find(f => f.id === fid)?.nome || '';

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Agenda</h1>
          <p className="text-slate-500 text-sm mt-1">Compromissos, vencimentos e eventos</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Novo Evento
        </Button>
      </div>

      <div className="flex gap-2 mb-6">
        {[
          { v: 'pendente', label: 'Pendentes' },
          { v: 'concluido', label: 'Concluídos' },
          { v: 'all', label: 'Todos' },
        ].map(f => (
          <button key={f.v} onClick={() => setFilterStatus(f.v)} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${filterStatus === f.v ? 'bg-[#1B3A5C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum evento encontrado.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(e => {
            const Icon = tipoIcons[e.tipo] || Calendar;
            const dt = e.data_hora ? new Date(e.data_hora) : null;
            const isPast = dt && dt < now && e.status === 'pendente';
            const isToday = dt && dt.toDateString() === now.toDateString();
            return (
              <div key={e.id} className={`bg-white rounded-xl border p-4 flex items-start gap-4 hover:shadow-md transition-shadow ${isPast ? 'border-red-200' : ''} ${e.status === 'concluido' ? 'opacity-60' : ''}`}>
                <button onClick={() => toggleConcluido(e)} className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${e.status === 'concluido' ? 'bg-green-500 border-green-500' : 'border-slate-300 hover:border-[#E07B39]'}`}>
                  {e.status === 'concluido' && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                </button>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isPast ? 'bg-red-50' : 'bg-slate-50'}`}>
                  <Icon className={`w-4 h-4 ${isPast ? 'text-red-500' : 'text-slate-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`font-medium text-slate-800 ${e.status === 'concluido' ? 'line-through' : ''}`}>{e.titulo}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[e.prioridade] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                      {e.prioridade === 'alta' ? 'Alta' : e.prioridade === 'media' ? 'Média' : 'Baixa'}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">{statusLabels[e.tipo]}</span>
                  </div>
                  {e.descricao && <p className="text-sm text-slate-500 mt-0.5">{e.descricao}</p>}
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                    {dt && (
                      <span className={`flex items-center gap-1 ${isPast ? 'text-red-500 font-medium' : isToday ? 'text-[#E07B39] font-medium' : ''}`}>
                        <Clock className="w-3 h-3" /> {formatDateTime(e.data_hora)}
                      </span>
                    )}
                    {empName(e.empreendimento_id) && <span>{empName(e.empreendimento_id)}</span>}
                    {fornName(e.fornecedor_id) && <span>Fornecedor: {fornName(e.fornecedor_id)}</span>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(e)}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(e.id)}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Editar Evento' : 'Novo Evento'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Título *</Label><Input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} /></div>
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
            <div><Label>Data e Hora *</Label><Input type="datetime-local" value={form.data_hora} onChange={e => setForm(f => ({ ...f, data_hora: e.target.value }))} /></div>
            <div>
              <Label>Empreendimento</Label>
              <Select value={form.empreendimento_id} onValueChange={v => setForm(f => ({ ...f, empreendimento_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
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
    </div>
  );
}