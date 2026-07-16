import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, Layers, ChevronRight, ChevronDown, ListTree } from 'lucide-react';

const emptyForm = { codigo: '', nome: '', ativa: true };

export default function FasesObra() {
  const [fases, setFases] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [expanded, setExpanded] = useState({});
  const [novoDet, setNovoDet] = useState({});

  const loadData = async () => {
    setLoading(true);
    try {
      const [fs, dets] = await Promise.all([
        base44.entities.FaseObra.list('codigo', 200),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
      ]);
      setFases(fs);
      setDetalhamentos(dets);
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
    if (!confirm('Excluir esta fase de obra? Os detalhamentos vinculados também serão removidos.')) return;
    await base44.entities.DetalhamentoFase.deleteMany({ fase_obra_id: id });
    await base44.entities.FaseObra.delete(id);
    loadData();
  };

  const toggleAtiva = async (item) => {
    await base44.entities.FaseObra.update(item.id, { ativa: !item.ativa });
    loadData();
  };

  const addDetalhamento = async (fase) => {
    const nome = (novoDet[fase.id] || '').trim();
    if (!nome) return;
    await base44.entities.DetalhamentoFase.create({
      fase_obra_id: fase.id,
      fase_obra_nome: fase.nome,
      fase_obra_codigo: fase.codigo,
      nome,
      tipo: 'Despesa',
      ativo: true,
    });
    setNovoDet({ ...novoDet, [fase.id]: '' });
    loadData();
  };

  const deleteDetalhamento = async (id) => {
    if (!confirm('Excluir este detalhamento?')) return;
    await base44.entities.DetalhamentoFase.delete(id);
    loadData();
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fases de Obra e Detalhamentos</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastre fases e seus detalhamentos para classificação de materiais e lançamentos</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Nova Fase
        </Button>
      </div>

      <div className="space-y-3">
        {fases.map(f => {
          const dets = detalhamentos.filter(d => d.fase_obra_id === f.id);
          const isOpen = expanded[f.id];
          return (
            <div key={f.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center px-4 py-3 hover:bg-slate-50">
                <button
                  className="mr-2 text-slate-400 hover:text-slate-600"
                  onClick={() => setExpanded(prev => ({ ...prev, [f.id]: !prev[f.id] }))}
                >
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
                <span className="font-mono text-slate-500 text-sm w-10">{f.codigo}</span>
                <span className="font-medium text-slate-700 flex-1">{f.nome}</span>
                <span className="text-xs text-slate-400 mr-3">{dets.length} detalhamento(s)</span>
                <Switch checked={f.ativa} onCheckedChange={() => toggleAtiva(f)} className="mr-3" />
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(f)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(f.id)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                </div>
              </div>
              {isOpen && (
                <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/50">
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {dets.map(d => (
                      <span key={d.id} className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-white border border-slate-200 text-slate-600">
                        {d.nome}
                        <button onClick={() => deleteDetalhamento(d.id)} className="text-red-400 hover:text-red-600">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {dets.length === 0 && <span className="text-xs text-slate-400">Nenhum detalhamento cadastrado.</span>}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Novo detalhamento..."
                      value={novoDet[f.id] || ''}
                      onChange={e => setNovoDet(prev => ({ ...prev, [f.id]: e.target.value }))}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addDetalhamento(f); } }}
                      className="h-8 text-sm"
                    />
                    <Button size="sm" onClick={() => addDetalhamento(f)} className="bg-[#1B3A5C] hover:bg-[#15293f] text-white flex-shrink-0">
                      <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {fases.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 py-12 text-center text-slate-400">
            <Layers className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            Nenhuma fase cadastrada.
          </div>
        )}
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
          <p className="text-xs text-slate-400 flex items-center gap-1"><ListTree className="w-3 h-3" /> Os detalhamentos são adicionados na lista de cada fase.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}