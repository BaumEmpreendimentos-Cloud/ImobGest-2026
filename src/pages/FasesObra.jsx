import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Layers, Pencil, Tags, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { statusLabels, titleCase } from '@/lib/format';
import { getEmpresaId } from '@/lib/empresaContext';
import { filterFasesByEmpresa } from '@/lib/faseFilter';
import EtapaEditor from '@/components/fases/EtapaEditor';
import ReassignInsumoDialog from '@/components/fases/ReassignInsumoDialog';
import CategoriaLancamentoDialog from '@/components/financeiro/CategoriaLancamentoDialog';
import { useToast } from '@/components/ui/use-toast';

const emptyForm = { nome: '', ativa: true, categoria: '' };

export default function FasesObra() {
  const { toast } = useToast();
  const [fases, setFases] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [reassign, setReassign] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [buscaFase, setBuscaFase] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [fs, dets, cats, emps] = await Promise.all([
        base44.entities.FaseObra.list('codigo', 200),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
        base44.entities.CategoriaLancamento.list('ordem', 200),
        base44.entities.Empresa.list('-created_date', 200),
      ]);
      setFases(filterFasesByEmpresa(fs));
      setDetalhamentos(dets);
      setCategorias(cats);
      setEmpresas(emps);
      setSelectedId((prev) => (prev && fs.some((f) => f.id === prev)) ? prev : (fs[0]?.id || null));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const selected = fases.find((f) => f.id === selectedId) || null;

  const openCreate = () => { setForm(emptyForm); setDialogOpen(true); };

  const handleCreate = async () => {
    if (!form.nome.trim()) return;
    if (!form.categoria) { toast({ title: 'Selecione a categoria da etapa.', variant: 'destructive' }); return; }
    try {
      const maxCodigo = fases.reduce((m, f) => Math.max(m, Number(f.codigo) || 0), 0);
      const nova = await base44.entities.FaseObra.create({
        nome: form.nome.trim(),
        ativa: form.ativa,
        categoria: form.categoria,
        codigo: maxCodigo + 1,
        empresa_id: getEmpresaId() || undefined,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      await loadData();
      setSelectedId(nova.id);
      toast({ title: 'Etapa criada com sucesso!' });
    } catch (e) {
      toast({ title: 'Erro ao criar etapa', description: e.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (fase) => {
    const count = detalhamentos.filter((d) => d.fase_obra_id === fase.id).length;
    if (count > 0) {
      alert(`Não é possível excluir a etapa "${fase.nome}" pois ela possui ${count} insumo(s) vinculado(s). Remova ou reatribua os insumos antes de excluir a etapa.`);
      return;
    }
    if (!confirm(`Excluir a etapa "${fase.nome}"?`)) return;
    const restantes = fases.filter((f) => f.id !== fase.id);
    setFases(restantes);
    setDetalhamentos((prev) => prev.filter((d) => d.fase_obra_id !== fase.id));
    if (selectedId === fase.id) setSelectedId(restantes[0]?.id || null);
    try {
      await base44.entities.DetalhamentoFase.deleteMany({ fase_obra_id: fase.id });
      await base44.entities.FaseObra.delete(fase.id);
    } catch (e) { loadData(); }
  };

  const toggleAtiva = async (fase) => {
    setFases((prev) => prev.map((f) => f.id === fase.id ? { ...f, ativa: !f.ativa } : f));
    try {
      await base44.entities.FaseObra.update(fase.id, { ativa: !fase.ativa });
    } catch (e) { loadData(); }
  };

  const handleEtapaSave = async (etapa, { nome, ativa, categoria }) => {
    setFases((prev) => prev.map((f) => f.id === etapa.id ? { ...f, nome, ativa, categoria } : f));
    try {
      await base44.entities.FaseObra.update(etapa.id, { nome, ativa, categoria });
      // Sincroniza a categoria em todos os lançamentos vinculados à etapa (repara registros antigos).
      if (categoria) {
        await base44.entities.LancamentoFinanceiro.updateMany({ fase_obra_id: etapa.id }, { $set: { categoria } });
      }
    } catch (e) { loadData(); }
  };

  const handleDetalhamentoSave = async (id, data) => {
    setDetalhamentos((prev) => prev.map((d) => d.id === id ? { ...d, ...data } : d));
    try {
      await base44.entities.DetalhamentoFase.update(id, data);
    } catch (e) { loadData(); }
  };

  const handleDetalhamentoDelete = async (id) => {
    const insumo = detalhamentos.find((d) => d.id === id);
    try {
      const vinc = await base44.entities.LancamentoFinanceiro.filter({ detalhamento_id: id });
      if (vinc.length > 0) {
        setReassign({ insumo, count: vinc.length });
        return;
      }
    } catch (e) { console.error(e); }
    if (!confirm('Excluir este insumo?')) return;
    setDetalhamentos((prev) => prev.filter((d) => d.id !== id));
    try {
      await base44.entities.DetalhamentoFase.delete(id);
    } catch (e) { loadData(); }
  };

  const handleReassignConfirm = async (novoInsumo) => {
    if (!novoInsumo) return;
    const oldId = reassign.insumo.id;
    const novaFase = fases.find((f) => f.id === novoInsumo.fase_obra_id);
    const setData = {
      detalhamento_id: novoInsumo.id,
      detalhamento_nome: novoInsumo.nome,
      fase_obra_id: novoInsumo.fase_obra_id,
      fase_obra_nome: novoInsumo.fase_obra_nome,
      ...(novaFase?.categoria ? { categoria: novaFase.categoria } : {}),
    };
    try {
      await base44.entities.LancamentoFinanceiro.updateMany({ detalhamento_id: oldId }, { $set: setData });
      await base44.entities.ItemNota.updateMany({ detalhamento_id: oldId }, { $set: setData });
      await base44.entities.DetalhamentoFase.delete(oldId);
    } catch (e) { console.error(e); }
    setReassign(null);
    await loadData();
  };

  const handleDetalhamentoAdd = async (etapa, nome, tipo) => {
    const novo = await base44.entities.DetalhamentoFase.create({
      empresa_id: etapa.empresa_id || getEmpresaId() || '',
      fase_obra_id: etapa.id,
      fase_obra_nome: etapa.nome,
      fase_obra_codigo: etapa.codigo,
      nome,
      tipo,
      ativo: true,
    });
    setDetalhamentos((prev) => [...prev, novo]);
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Etapas da Obra e Insumos</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastre etapas e seus insumos para classificação de materiais e lançamentos</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCatDialogOpen(true)} className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <Tags className="w-4 h-4 mr-1" /> Categorias
          </Button>
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Nova Etapa
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4">
        <div className="space-y-2">
          <div className="relative mb-2">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input value={buscaFase} onChange={(e) => setBuscaFase(e.target.value)} placeholder="Buscar etapa..." className="pl-8 h-9" />
          </div>
          {[...fases]
            .filter((f) => (f.nome || '').toLowerCase().includes(buscaFase.trim().toLowerCase()))
            .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
            .map((f) => {
            const count = detalhamentos.filter((d) => d.fase_obra_id === f.id).length;
            const isSelected = selectedId === f.id;
            return (
              <div
                key={f.id}
                onClick={() => setSelectedId(f.id)}
                className={`cursor-pointer rounded-xl border p-3 transition-colors ${isSelected ? 'bg-blue-50 border-[#1B3A5C]' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
              >
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium truncate ${isSelected ? 'text-[#1B3A5C]' : 'text-slate-700'}`}>{titleCase(f.nome)}</p>
                    <p className="text-xs text-slate-400">{count} insumo(s)</p>
                  </div>
                  <Switch checked={f.ativa !== false} onCheckedChange={() => toggleAtiva(f)} onClick={(e) => e.stopPropagation()} />
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setSelectedId(f.id); }} title="Editar"><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDelete(f); }} title="Excluir"><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                </div>
              </div>
            );
          })}
          {fases.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 py-12 text-center text-slate-400">
              <Layers className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              Nenhuma etapa cadastrada.
            </div>
          )}
        </div>

        <EtapaEditor
          etapa={selected}
          fases={fases}
          detalhamentos={detalhamentos}
          categorias={categorias}
          onEtapaSave={handleEtapaSave}
          onDetalhamentoSave={handleDetalhamentoSave}
          onDetalhamentoDelete={handleDetalhamentoDelete}
          onDetalhamentoAdd={handleDetalhamentoAdd}
        />
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nova Etapa</DialogTitle></DialogHeader>
          <div className="py-2 space-y-3">
            <div>
              <Label>Categoria *</Label>
              <Select value={form.categoria} onValueChange={(v) => setForm((f) => ({ ...f, categoria: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar categoria..." /></SelectTrigger>
                <SelectContent>
                  {categorias.filter(c => c.ativo !== false).map(c => <SelectItem key={c.id || c.nome} value={c.nome}>{statusLabels[c.nome] || c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nome *</Label>
              <Input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} autoFocus placeholder="Ex.: Fundação, Estrutura, Acabamento..." />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.ativa} onCheckedChange={(v) => setForm((f) => ({ ...f, ativa: v }))} />
              <span>Etapa ativa</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Criar Etapa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CategoriaLancamentoDialog
        open={catDialogOpen}
        onOpenChange={setCatDialogOpen}
        onSaved={loadData}
        empresas={empresas}
        empresaId={getEmpresaId() || ''}
      />

      <ReassignInsumoDialog
        open={!!reassign}
        insumoNome={reassign?.insumo?.nome}
        lancamentosCount={reassign?.count || 0}
        insumos={reassign ? detalhamentos.filter((d) => d.id !== reassign.insumo.id) : []}
        onConfirm={handleReassignConfirm}
        onCancel={() => setReassign(null)}
      />
    </div>
  );
}