import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Pencil, Search } from 'lucide-react';
import { statusLabels } from '@/lib/format';

const TIPOS = [
  { value: 'despesa', label: 'Despesa' },
  { value: 'receita', label: 'Receita' },
  { value: 'ambos', label: 'Ambos' },
];

export default function CategoriaLancamentoDialog({ open, onOpenChange, onSaved, empresas = [], empresaId = null }) {
  const [items, setItems] = useState([]);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('despesa');
  const [selEmpresa, setSelEmpresa] = useState(empresaId || '');
  const [buscaCat, setBuscaCat] = useState('');

  useEffect(() => { if (empresaId) setSelEmpresa(empresaId); }, [empresaId]);

  const load = async () => {
    try {
      let data = await base44.entities.CategoriaLancamento.list('ordem', 200);
      if (selEmpresa) data = data.filter(c => c.empresa_id === selEmpresa);
      setItems(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { if (open) load(); }, [open, selEmpresa]);

  const itemsFiltrados = items
    .slice()
    .sort((a, b) => (statusLabels[a.nome] || a.nome || '').localeCompare(statusLabels[b.nome] || b.nome || ''))
    .filter((c) => !buscaCat.trim() || (statusLabels[c.nome] || c.nome || '').toLowerCase().includes(buscaCat.trim().toLowerCase()));

  const add = async () => {
    if (!nome.trim()) return;
    const eid = selEmpresa || empresaId;
    if (!eid) { alert('Selecione uma empresa antes de criar a categoria.'); return; }
    try {
      const ordem = items.reduce((m, c) => Math.max(m, c.ordem || 0), 0) + 1;
      await base44.entities.CategoriaLancamento.create({ nome: nome.trim(), tipo, ativo: true, ordem, empresa_id: eid });
      setNome(''); setTipo('despesa');
      await load(); onSaved?.();
    } catch (e) { alert('Erro ao criar categoria.'); }
  };

  const toggle = async (c) => {
    setItems(prev => prev.map(x => x.id === c.id ? { ...x, ativo: !c.ativo } : x));
    try { await base44.entities.CategoriaLancamento.update(c.id, { ativo: !c.ativo }); onSaved?.(); } catch (e) { load(); }
  };

  const rename = async (c) => {
    const novo = prompt('Novo nome da categoria:', c.nome);
    if (!novo || !novo.trim() || novo.trim() === c.nome) return;
    setItems(prev => prev.map(x => x.id === c.id ? { ...x, nome: novo.trim() } : x));
    try { await base44.entities.CategoriaLancamento.update(c.id, { nome: novo.trim() }); onSaved?.(); } catch (e) { load(); }
  };

  const remove = async (c) => {
    if (!confirm(`Excluir a categoria "${statusLabels[c.nome] || c.nome}"?`)) return;
    setItems(prev => prev.filter(x => x.id !== c.id));
    try { await base44.entities.CategoriaLancamento.delete(c.id); onSaved?.(); } catch (e) { load(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Gerenciar Categorias de Lançamento</DialogTitle></DialogHeader>
        <div className="py-2 space-y-3">
          {!empresaId && empresas.length > 0 && (
            <div>
              <Label className="text-xs">Empresa</Label>
              <Select value={selEmpresa} onValueChange={setSelEmpresa}>
                <SelectTrigger><SelectValue placeholder="Selecionar empresa..." /></SelectTrigger>
                <SelectContent>{empresas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Label className="text-xs">Nova categoria</Label>
              <Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Taxas Condominiais" onKeyDown={e => e.key === 'Enter' && add()} />
            </div>
            <div className="w-32">
              <Label className="text-xs">Tipo</Label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIPOS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button type="button" onClick={add} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"><Plus className="w-4 h-4" /></Button>
          </div>
          <div className="relative mb-2">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input value={buscaCat} onChange={(e) => setBuscaCat(e.target.value)} placeholder="Buscar categoria..." className="pl-8 h-9" />
          </div>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {itemsFiltrados.map(c => (
              <div key={c.id} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-700 truncate">{statusLabels[c.nome] || c.nome}</p>
                  <p className="text-[11px] text-slate-400">{TIPOS.find(t => t.value === c.tipo)?.label || c.tipo}</p>
                </div>
                <Switch checked={c.ativo !== false} onCheckedChange={() => toggle(c)} />
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => rename(c)} title="Editar"><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove(c)} title="Excluir"><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
              </div>
            ))}
            {itemsFiltrados.length === 0 && <p className="text-center text-slate-400 py-6 text-sm">{items.length === 0 ? 'Nenhuma categoria cadastrada.' : 'Nenhuma categoria encontrada.'}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Concluir</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}