import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Boxes } from 'lucide-react';
import { formatCurrency, statusColors, statusLabels } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

const emptyForm = {
  empreendimento_id: '', bloco_id: '', tipo: 'apartamento', numero: '', andar: '',
  metragem: '', valor_tabela: '', status: 'disponivel',
  dormitorios: '', banheiros: '', vagas: ''
};

export default function Estoque() {
  const contentRef = useRef(null);
  const [items, setItems] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [blocos, setBlocos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filterEmp, setFilterEmp] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [unis, emps, blcs] = await Promise.all([
        base44.entities.Unidade.list('-created_date', 500),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Bloco.list('-created_date', 200),
      ]);
      setItems(unis);
      setEmpreendimentos(emps);
      setBlocos(blcs);
      const params = new URLSearchParams(window.location.search);
      const empParam = params.get('emp');
      if (empParam) setFilterEmp(empParam);
    } catch (e) { console.error(e); }
    setLoading(false);
  };


  useEffect(() => { loadData(); }, []);

  const filteredBlocos = blocos.filter(b => !form.empreendimento_id || b.empreendimento_id === form.empreendimento_id);

  const openCreate = () => {
    setForm({ ...emptyForm, empreendimento_id: filterEmp !== 'all' ? filterEmp : '' });
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, metragem: item.metragem || '', valor_tabela: item.valor_tabela || '', dormitorios: item.dormitorios || '', banheiros: item.banheiros || '', vagas: item.vagas || '' });
    setEditing(item); setDialogOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    if (!form.empreendimento_id) { alert('Selecione o projeto da unidade.'); return; }
    if (!String(form.numero || '').trim()) { alert('Informe o número/identificação da unidade.'); return; }
    setSaving(true);
    try {
      const projeto = empreendimentos.find(e => e.id === form.empreendimento_id);
      const payload = {
        empreendimento_id: form.empreendimento_id,
        empresa_id: projeto?.empresa_id || undefined,
        bloco_id: form.bloco_id || '',
        tipo: form.tipo || 'apartamento',
        numero: String(form.numero).trim(),
        andar: form.andar || '',
        metragem: Number(form.metragem) || 0,
        valor_tabela: Number(form.valor_tabela) || 0,
        status: form.status || 'disponivel',
        dormitorios: Number(form.dormitorios) || 0,
        banheiros: Number(form.banheiros) || 0,
        vagas: Number(form.vagas) || 0,
      };
      if (editing) await base44.entities.Unidade.update(editing.id, payload);
      else await base44.entities.Unidade.create(payload);
      setDialogOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await loadData(true);
    } catch (e) {
      console.error(e);
      alert('Não foi possível salvar a unidade: ' + (e.message || 'erro desconhecido'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir esta unidade?')) return;
    await base44.entities.Unidade.delete(id);
    loadData();
  };

  const filtered = items.filter(u =>
    (filterEmp === 'all' || u.empreendimento_id === filterEmp) &&
    (filterStatus === 'all' || u.status === filterStatus)
  );

  const empName = (eid) => empreendimentos.find(e => e.id === eid)?.nome || '—';
  const blocoName = (bid) => blocos.find(b => b.id === bid)?.nome || '—';

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  const stats = {
    total: filtered.length,
    disponivel: filtered.filter(u => u.status === 'disponivel').length,
    reservado: filtered.filter(u => u.status === 'reservado').length,
    vendido: filtered.filter(u => u.status === 'vendido').length,
  };

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Estoque de Unidades</h1>
          <p className="text-slate-500 text-sm mt-1">Controle de unidades por projeto</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Estoque de Unidades" />
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Nova Unidade
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={filterEmp} onValueChange={setFilterEmp}>
          <SelectTrigger className="w-52"><SelectValue placeholder="Projeto" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Projetos</SelectItem>
            {empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Status</SelectItem>
            <SelectItem value="disponivel">Disponível</SelectItem>
            <SelectItem value="reservado">Reservado</SelectItem>
            <SelectItem value="vendido">Vendido</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-4 mb-6 text-sm">
        <span className="text-slate-400">Total: <b className="text-slate-700">{stats.total}</b></span>
        <span className="text-green-600">Disponíveis: <b>{stats.disponivel}</b></span>
        <span className="text-yellow-600">Reservadas: <b>{stats.reservado}</b></span>
        <span className="text-red-600">Vendidas: <b>{stats.vendido}</b></span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Boxes className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhuma unidade encontrada.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Unidade</th>
                <th className="text-left px-4 py-2">Projeto</th>
                <th className="text-left px-4 py-2">Bloco</th>
                <th className="text-left px-4 py-2">Tipo</th>
                <th className="text-right px-4 py-2">m²</th>
                <th className="text-right px-4 py-2">Valor</th>
                <th className="text-center px-4 py-2">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(u => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-700">{u.numero}{u.andar ? ` · ${u.andar}º` : ''}</td>
                  <td className="px-4 py-2 text-slate-500">{empName(u.empreendimento_id)}</td>
                  <td className="px-4 py-2 text-slate-500">{blocoName(u.bloco_id)}</td>
                  <td className="px-4 py-2 text-slate-500">{statusLabels[u.tipo]}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{u.metragem || '—'}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(u.valor_tabela)}</td>
                  <td className="px-4 py-2 text-center"><span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[u.status]}`}>{statusLabels[u.status]}</span></td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(u)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(u.id)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Unidade' : 'Nova Unidade'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Projeto *</Label>
              <Select value={form.empreendimento_id} onValueChange={v => setForm(f => ({ ...f, empreendimento_id: v, bloco_id: '' }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{empreendimentos.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Bloco</Label>
              <Select value={form.bloco_id} onValueChange={v => setForm(f => ({ ...f, bloco_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>{filteredBlocos.map(b => <SelectItem key={b.id} value={b.id}>{b.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={v => setForm(f => ({ ...f, tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="apartamento">Apartamento</SelectItem>
                  <SelectItem value="casa">Casa</SelectItem>
                  <SelectItem value="sala">Sala</SelectItem>
                  <SelectItem value="loja">Loja</SelectItem>
                  <SelectItem value="lote">Lote</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Número *</Label><Input value={form.numero} onChange={e => setForm(f => ({ ...f, numero: e.target.value }))} /></div>
            <div><Label>Andar</Label><Input value={form.andar} onChange={e => setForm(f => ({ ...f, andar: e.target.value }))} /></div>
            <div><Label>Metragem (m²)</Label><Input type="number" value={form.metragem} onChange={e => setForm(f => ({ ...f, metragem: e.target.value }))} /></div>
            <div><Label>Valor de Tabela</Label><Input type="number" value={form.valor_tabela} onChange={e => setForm(f => ({ ...f, valor_tabela: e.target.value }))} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="disponivel">Disponível</SelectItem>
                  <SelectItem value="reservado">Reservado</SelectItem>
                  <SelectItem value="vendido">Vendido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Dormitórios</Label><Input type="number" value={form.dormitorios} onChange={e => setForm(f => ({ ...f, dormitorios: e.target.value }))} /></div>
            <div><Label>Banheiros</Label><Input type="number" value={form.banheiros} onChange={e => setForm(f => ({ ...f, banheiros: e.target.value }))} /></div>
            <div><Label>Vagas</Label><Input type="number" value={form.vagas} onChange={e => setForm(f => ({ ...f, vagas: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}