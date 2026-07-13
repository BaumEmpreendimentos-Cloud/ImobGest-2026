import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, Building2, MapPin, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';

const emptyForm = {
  nome: '', descricao: '', tipo: 'vertical', status: 'planejamento',
  endereco: '', cidade: '', estado: '', cep: '',
  data_inicio: '', data_prevista_entrega: '',
  orcamento_total_obra: '', valor_total_vendas: ''
};

export default function Empreendimentos() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Empreendimento.list('-created_date', 100);
      setItems(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { navigate('/novo-empreendimento'); };
  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, data_inicio: item.data_inicio?.split('T')[0] || '', data_prevista_entrega: item.data_prevista_entrega?.split('T')[0] || '' });
    setEditing(item); setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, orcamento_total_obra: Number(form.orcamento_total_obra) || 0, valor_total_vendas: Number(form.valor_total_vendas) || 0 };
    if (editing) {
      await base44.entities.Empreendimento.update(editing.id, payload);
    } else {
      await base44.entities.Empreendimento.create(payload);
    }
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este empreendimento?')) return;
    await base44.entities.Empreendimento.delete(id);
    loadData();
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Empreendimentos</h1>
          <p className="text-slate-500 text-sm mt-1">Gestão de empreendimentos imobiliários</p>
        </div>
        <Button onClick={() => navigate('/novo-empreendimento')} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Novo Empreendimento
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum empreendimento cadastrado ainda.</p>
          <Button onClick={() => navigate('/novo-empreendimento')} variant="outline" className="mt-4">Criar primeiro empreendimento</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow group">
              <div className="h-28 bg-gradient-to-br from-[#1B3A5C] to-[#2a4f7a] flex items-center justify-center relative">
                <Building2 className="w-10 h-10 text-white/30" />
                <span className={`absolute top-3 right-3 text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[item.status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                  {statusLabels[item.status] || item.status}
                </span>
              </div>
              <div className="p-4">
                <Link to={`/empreendimentos/${item.id}`}>
                  <h3 className="font-semibold text-slate-800 group-hover:text-[#E07B39] transition-colors">{item.nome}</h3>
                </Link>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                  <MapPin className="w-3 h-3" /> {item.cidade || '—'} / {item.estado || '—'}
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                  <Calendar className="w-3 h-3" /> Entrega: {formatDate(item.data_prevista_entrega)}
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-[10px] text-slate-400">Orçamento Obra</p>
                    <p className="text-sm font-medium text-slate-700">{formatCurrency(item.orcamento_total_obra)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(item)}>
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(item.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Empreendimento' : 'Novo Empreendimento'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Nome *</Label>
              <Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={v => setForm(f => ({ ...f, tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vertical">Vertical</SelectItem>
                  <SelectItem value="loteamento">Loteamento</SelectItem>
                  <SelectItem value="misto">Misto</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planejamento">Planejamento</SelectItem>
                  <SelectItem value="em_obra">Em Obra</SelectItem>
                  <SelectItem value="pronto">Pronto</SelectItem>
                  <SelectItem value="entregue">Entregue</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>Endereço</Label><Input value={form.endereco} onChange={e => setForm(f => ({ ...f, endereco: e.target.value }))} /></div>
            <div><Label>Cidade</Label><Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} /></div>
            <div><Label>Estado</Label><Input value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} /></div>
            <div><Label>CEP</Label><Input value={form.cep} onChange={e => setForm(f => ({ ...f, cep: e.target.value }))} /></div>
            <div><Label>Orçamento Total Obra</Label><MoneyInput value={form.orcamento_total_obra} onChange={v => setForm(f => ({ ...f, orcamento_total_obra: v }))} /></div>
            <div><Label>Data Início</Label><Input type="date" value={form.data_inicio} onChange={e => setForm(f => ({ ...f, data_inicio: e.target.value }))} /></div>
            <div><Label>Previsão Entrega</Label><Input type="date" value={form.data_prevista_entrega} onChange={e => setForm(f => ({ ...f, data_prevista_entrega: e.target.value }))} /></div>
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