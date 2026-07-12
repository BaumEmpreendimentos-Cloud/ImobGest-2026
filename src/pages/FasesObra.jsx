import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, Layers } from 'lucide-react';

const emptyForm = { codigo: '', nome: '', ativa: true };

export default function FasesObra() {
  const [fases, setFases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.FaseObra.list('codigo', 200);
      setFases(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => {
    setForm({ ...item, codigo: String(item.codigo || '') });
    setEditing(item);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, codigo: Number(form.codigo) || 0 };
    if (editing) await base44.entities.FaseObra.update(editing.id, payload);
    else await base44.entities.FaseObra.create(payload);
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir esta fase de obra?')) return;
    await base44.entities.FaseObra.delete(id);
    loadData();
  };

  const toggleAtiva = async (item) => {
    await base44.entities.FaseObra.update(item.id, { ativa: !item.ativa });
    loadData();
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fases de Obra</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastre e gerencie as fases para classificação de materiais</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Nova Fase
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2 w-20">Código</th>
              <th className="text-left px-4 py-2">Nome da Fase</th>
              <th className="text-center px-4 py-2 w-24">Ativa</th>
              <th className="px-4 py-2 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {fases.map(f => (
              <tr key={f.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-mono text-slate-600">{f.codigo}</td>
                <td className="px-4 py-2 font-medium text-slate-700">{f.nome}</td>
                <td className="px-4 py-2 text-center">
                  <Switch checked={f.ativa} onCheckedChange={() => toggleAtiva(f)} />
                </td>
                <td className="px-4 py-2">
                  <div className="flex gap-1 justify-end">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(f)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(f.id)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {fases.length === 0 && (
              <tr>
                <td colSpan={4} className="py-12 text-center text-slate-400">
                  <Layers className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  Nenhuma fase cadastrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Editar Fase' : 'Nova Fase'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-3 gap-4 py-2">
            <div className="col-span-1">
              <Label>Código *</Label>
              <Input type="number" value={form.codigo} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <Label>Nome *</Label>
              <Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
            </div>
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