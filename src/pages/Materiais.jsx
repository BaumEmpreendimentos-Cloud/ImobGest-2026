import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Package, Search, Layers } from 'lucide-react';
import { formatCurrency, formatDate, titleCase } from '@/lib/format';
import { useAuth } from '@/lib/AuthContext';
import MoneyInput from '@/components/ui/money-input';
import PrintButton from '@/components/PrintButton';
import HistoricoPrecoDialog from '@/components/materiais/HistoricoPrecoDialog';

const emptyForm = {
  nome: '', detalhamento_id: '', detalhamento_nome: '',
  fase_obra_id: '', fase_obra_nome: '', unidade: '',
  valor_unitario_ultima_compra: null, ultima_data_compra: '',
  ultimo_fornecedor_id: '', ultimo_fornecedor_nome: ''
};

export default function Materiais() {
  const contentRef = useRef(null);
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [fases, setFases] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [filtroFase, setFiltroFase] = useState('todas');
  const [filtroDetalhamento, setFiltroDetalhamento] = useState('todos');
  const [histDialog, setHistDialog] = useState({ open: false, material: null });
  const [unifyDialog, setUnifyDialog] = useState({ open: false, preview: null, running: false });

  const loadData = async () => {
    setLoading(true);
    try {
      const [data, dets, fas, fors] = await Promise.all([
        base44.entities.Material.list('-ultima_data_compra', 500),
        base44.entities.DetalhamentoFase.list('-created_date', 500),
        base44.entities.FaseObra.list('-created_date', 200),
        base44.entities.Fornecedor.list('-created_date', 500)
      ]);
      setItems(data);
      setDetalhamentos(dets);
      setFases(fas);
      setFornecedores(fors);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => { setForm({ ...emptyForm, ...item }); setEditing(item); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.nome?.trim()) { alert('Informe a descrição do material/insumo.'); return; }
    const det = detalhamentos.find(d => d.id === form.detalhamento_id);
    const fase = fases.find(f => f.id === form.fase_obra_id);
    const forn = fornecedores.find(f => f.id === form.ultimo_fornecedor_id);
    const payload = {
      ...form,
      detalhamento_nome: det?.nome || '',
      fase_obra_nome: fase?.nome || '',
      ultimo_fornecedor_nome: forn?.nome || ''
    };
    if (editing) {
      await base44.entities.Material.update(editing.id, payload);
    } else {
      if (!user?.empresa_id) {
        alert('Seu usuário não está vinculado a uma empresa.');
        return;
      }
      await base44.entities.Material.create({ ...payload, empresa_id: user.empresa_id });
    }
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este material?')) return;
    await base44.entities.Material.delete(id);
    loadData();
  };

  const previewUnify = async () => {
    setUnifyDialog({ open: true, preview: null, running: true });
    try {
      const [mats, hists] = await Promise.all([
        base44.entities.Material.list('-created_date', 1000),
        base44.entities.HistoricoPrecoMaterial.list('-created_date', 5000),
      ]);
      const grupos = {};
      mats.forEach(m => {
        if (!m.detalhamento_id) return;
        const key = `${m.detalhamento_id}|||${m.empresa_id || ''}`;
        if (!grupos[key]) grupos[key] = [];
        grupos[key].push(m);
      });
      let duplicados = 0;
      let gruposComDup = 0;
      Object.values(grupos).forEach(g => {
        if (g.length > 1) { gruposComDup++; duplicados += g.length - 1; }
      });
      setUnifyDialog({ open: true, preview: { total: mats.length, gruposComDup, duplicados }, running: false });
    } catch (e) {
      console.error(e);
      setUnifyDialog({ open: true, preview: { error: e.message }, running: false });
    }
  };

  const runUnify = async () => {
    setUnifyDialog(s => ({ ...s, running: true }));
    try {
      const [mats, hists] = await Promise.all([
        base44.entities.Material.list('-created_date', 1000),
        base44.entities.HistoricoPrecoMaterial.list('-created_date', 5000),
      ]);
      const grupos = {};
      mats.forEach(m => {
        if (!m.detalhamento_id) return;
        const key = `${m.detalhamento_id}|||${m.empresa_id || ''}`;
        if (!grupos[key]) grupos[key] = [];
        grupos[key].push(m);
      });
      const ops = [];
      let excluidos = 0, histReatrib = 0;
      for (const grupo of Object.values(grupos)) {
        if (grupo.length <= 1) continue;
        const sobrevivente = grupo.reduce((best, m) => {
          const bd = best.ultima_data_compra || '';
          const md = m.ultima_data_compra || '';
          return md > bd ? m : best;
        });
        const detNome = sobrevivente.detalhamento_nome || grupo[0].detalhamento_nome || '';
        if (detNome && sobrevivente.nome !== detNome) {
          ops.push(base44.entities.Material.update(sobrevivente.id, { nome: detNome }));
        }
        for (const dup of grupo.filter(m => m.id !== sobrevivente.id)) {
          const hd = hists.filter(h => h.material_id === dup.id);
          for (const h of hd) {
            ops.push(base44.entities.HistoricoPrecoMaterial.update(h.id, { material_id: sobrevivente.id }));
            histReatrib++;
          }
          ops.push(base44.entities.Material.delete(dup.id));
          excluidos++;
        }
      }
      for (let i = 0; i < ops.length; i += 10) {
        await Promise.all(ops.slice(i, i + 10));
      }
      setUnifyDialog({ open: false, preview: null, running: false });
      loadData();
      alert(`Unificação concluída: ${excluidos} duplicado(s) removido(s), ${histReatrib} histórico(s) reatribuído(s).`);
    } catch (e) {
      console.error(e);
      setUnifyDialog(s => ({ ...s, running: false }));
      alert('Erro ao unificar: ' + (e.message || ''));
    }
  };

  const filtered = items.filter(m => {
    const matchSearch = !search ||
      m.nome?.toLowerCase().includes(search.toLowerCase()) ||
      m.detalhamento_nome?.toLowerCase().includes(search.toLowerCase());
    const matchFase = filtroFase === 'todas' || m.fase_obra_id === filtroFase;
    const matchDet = filtroDetalhamento === 'todos' || m.detalhamento_id === filtroDetalhamento;
    return matchSearch && matchFase && matchDet;
  }).sort((a, b) => (a.detalhamento_nome || a.nome || '').localeCompare(b.detalhamento_nome || b.nome || '', 'pt-BR'));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div ref={contentRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Materiais / Insumos</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastro de materiais com valor da última compra</p>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={contentRef} title="Materiais / Insumos" />
          <Button variant="outline" onClick={previewUnify} className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <Layers className="w-4 h-4 mr-1" /> Unificar Materiais
          </Button>
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Material
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input placeholder="Buscar por nome ou detalhamento..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filtroFase} onValueChange={setFiltroFase}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Etapa da Obra" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as Etapas</SelectItem>
            {fases.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtroDetalhamento} onValueChange={setFiltroDetalhamento}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Detalhamento" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os Detalhamentos</SelectItem>
            {detalhamentos.map(d => <SelectItem key={d.id} value={d.id}>{d.nome}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum material cadastrado. Os materiais são criados automaticamente ao importar notas fiscais com detalhamento vinculado.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-medium">Insumo</th>
                  <th className="text-left px-4 py-3 font-medium">Etapa</th>
                  <th className="text-right px-4 py-3 font-medium">Valor Última Compra</th>
                  <th className="text-left px-4 py-3 font-medium">Fornecedor</th>
                  <th className="text-right px-4 py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(m => (
                  <tr key={m.id} className="border-t border-slate-100 hover:bg-slate-50/50 cursor-pointer" onClick={() => setHistDialog({ open: true, material: m })}>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span>{titleCase(m.detalhamento_nome || m.nome)}</span>
                        {m.valor_unitario_ultima_compra != null && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-orange-50 text-[#E07B39] border border-orange-200 font-medium">Histórico</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.fase_obra_nome ? titleCase(m.fase_obra_nome) : '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-800 font-medium">
                      {m.valor_unitario_ultima_compra != null ? formatCurrency(m.valor_unitario_ultima_compra) : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.ultimo_fornecedor_nome || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(m)}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(m.id)}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Material' : 'Novo Material'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Descrição do Material / Insumo *</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
            <div className="col-span-2">
              <Label>Detalhamento</Label>
              <Select value={form.detalhamento_id || 'nenhum'} onValueChange={v => setForm(f => ({ ...f, detalhamento_id: v === 'nenhum' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">— Nenhum —</SelectItem>
                  {detalhamentos.map(d => <SelectItem key={d.id} value={d.id}>{d.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Etapa da Obra</Label>
              <Select value={form.fase_obra_id || 'nenhum'} onValueChange={v => setForm(f => ({ ...f, fase_obra_id: v === 'nenhum' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">— Nenhuma —</SelectItem>
                  {fases.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Unidade</Label><Input value={form.unidade} onChange={e => setForm(f => ({ ...f, unidade: e.target.value }))} placeholder="ex.: m², un, kg" /></div>
            <div><Label>Valor Unitário (Última Compra)</Label><MoneyInput value={form.valor_unitario_ultima_compra} onChange={v => setForm(f => ({ ...f, valor_unitario_ultima_compra: v }))} /></div>
            <div><Label>Data da Última Compra</Label><Input type="date" value={form.ultima_data_compra || ''} onChange={e => setForm(f => ({ ...f, ultima_data_compra: e.target.value }))} /></div>
            <div className="col-span-2">
              <Label>Fornecedor da Última Compra</Label>
              <Select value={form.ultimo_fornecedor_id || 'nenhum'} onValueChange={v => setForm(f => ({ ...f, ultimo_fornecedor_id: v === 'nenhum' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">— Nenhum —</SelectItem>
                  {fornecedores.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HistoricoPrecoDialog
        open={histDialog.open}
        onOpenChange={(v) => setHistDialog(prev => ({ ...prev, open: v }))}
        material={histDialog.material}
      />

      <Dialog open={unifyDialog.open} onOpenChange={(v) => !unifyDialog.running && setUnifyDialog(s => ({ ...s, open: v }))}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Layers className="w-5 h-5 text-[#1B3A5C]" /> Unificar Materiais</DialogTitle></DialogHeader>
          {unifyDialog.running && !unifyDialog.preview ? (
            <div className="flex items-center justify-center py-8"><div className="w-6 h-6 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>
          ) : unifyDialog.preview?.error ? (
            <p className="text-sm text-red-600">Erro: {unifyDialog.preview.error}</p>
          ) : unifyDialog.preview ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-slate-600">
                Serão unificados materiais duplicados que compartilham o mesmo <strong>detalhamento (insumo)</strong>.
                O registro com data de compra mais recente será mantido e o histórico de preços será reagrupado.
              </p>
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-3 space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Total de materiais:</span><span className="font-medium text-slate-800">{unifyDialog.preview.total}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Grupos com duplicados:</span><span className="font-medium text-slate-800">{unifyDialog.preview.gruposComDup}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Duplicados a remover:</span><span className="font-medium text-red-600">{unifyDialog.preview.duplicados}</span></div>
              </div>
              {unifyDialog.preview.duplicados === 0 ? (
                <p className="text-sm text-green-600 text-center py-2">Nenhum duplicado encontrado. Os materiais já estão unificados.</p>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setUnifyDialog(s => ({ ...s, open: false }))} disabled={unifyDialog.running}>Cancelar</Button>
            <Button
              onClick={runUnify}
              disabled={unifyDialog.running || !unifyDialog.preview || unifyDialog.preview?.duplicados === 0}
              className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
            >
              {unifyDialog.running ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" /> Unificando...</> : 'Confirmar Unificação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}