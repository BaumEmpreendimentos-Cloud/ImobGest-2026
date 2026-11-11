import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, HardHat, Phone, Mail, GitMerge, Receipt } from 'lucide-react';
import { statusLabels } from '@/lib/format';
import { useAuth } from '@/lib/AuthContext';
import MergeFornecedoresDialog from '@/components/fornecedores/MergeFornecedoresDialog';

const REGIME_LABELS = {
  simples_nacional_normal: 'Simples Nacional Normal',
  simples_nacional_regular: 'Simples Nacional Regular',
  simples_nacional_hibrido: 'Simples Nacional Híbrido',
  cbs_ibs: 'CBS/IBS',
};

const emptyForm = {
  nome: '', cnpj: '', email: '', telefone: '', categoria_servico: 'construcao',
  regime_tributario: 'simples_nacional_normal', gera_credito_fiscal: false,
  endereco: '', cidade: '', estado: '', contato_responsavel: ''
};

export default function Fornecedores() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [selEmpresa, setSelEmpresa] = useState(user?.empresa_id || '');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [mergeOpen, setMergeOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [data, emps] = await Promise.all([
        base44.entities.Fornecedor.list('-created_date', 200),
        base44.entities.Empresa.list('-created_date', 200),
      ]);
      setItems(data);
      setEmpresas(emps);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => { setForm({ ...emptyForm, ...item }); setEditing(item); setDialogOpen(true); };

  const handleSave = async () => {
    if (editing) {
      await base44.entities.Fornecedor.update(editing.id, form);
    } else {
      const eid = user?.empresa_id || selEmpresa;
      if (!eid) { alert('Selecione uma empresa antes de cadastrar o fornecedor.'); return; }
      await base44.entities.Fornecedor.create({ ...form, empresa_id: eid });
    }
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este fornecedor?')) return;
    await base44.entities.Fornecedor.delete(id);
    loadData();
  };

  const filtered = items.filter(f =>
    !search || f.nome?.toLowerCase().includes(search.toLowerCase()) || f.cnpj?.includes(search)
  );

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fornecedores</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastro de fornecedores e prestadores de serviço</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setMergeOpen(true)} variant="outline" className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white">
            <GitMerge className="w-4 h-4 mr-1" /> Mesclar
          </Button>
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Fornecedor
          </Button>
        </div>
      </div>

      <Input placeholder="Buscar por nome ou CNPJ..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs mb-4" />

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <HardHat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum fornecedor cadastrado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(f => (
            <div key={f.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center flex-shrink-0">
                    <HardHat className="w-5 h-5 text-[#E07B39]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{f.nome}</p>
                    <p className="text-xs text-slate-400">CNPJ: {f.cnpj}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(f)}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(f.id)}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                </div>
              </div>
              <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium mb-2">{statusLabels[f.categoria_servico]}</span>
              {f.regime_tributario && (
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200">{REGIME_LABELS[f.regime_tributario] || f.regime_tributario}</span>
                  {f.gera_credito_fiscal ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-200 flex items-center gap-0.5">
                      <Receipt className="w-2.5 h-2.5" /> Gera crédito
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-50 text-slate-400 border border-slate-200">Sem crédito</span>
                  )}
                </div>
              )}
              <div className="space-y-1 text-xs text-slate-500">
                {f.telefone && <div className="flex items-center gap-1"><Phone className="w-3 h-3" /> {f.telefone}</div>}
                {f.email && <div className="flex items-center gap-1"><Mail className="w-3 h-3" /> {f.email}</div>}
                {f.contato_responsavel && <div className="text-slate-400">Resp.: {f.contato_responsavel}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Fornecedor' : 'Novo Fornecedor'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            {!user?.empresa_id && empresas.length > 0 && !editing && (
              <div className="col-span-2">
                <Label>Empresa *</Label>
                <Select value={selEmpresa} onValueChange={setSelEmpresa}>
                  <SelectTrigger><SelectValue placeholder="Selecionar empresa..." /></SelectTrigger>
                  <SelectContent>{empresas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="col-span-2"><Label>Nome / Razão Social *</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
            <div><Label>CNPJ *</Label><Input value={form.cnpj} onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
            <div>
              <Label>Categoria de Serviço</Label>
              <Select value={form.categoria_servico} onValueChange={v => setForm(f => ({ ...f, categoria_servico: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="construcao">Construção</SelectItem>
                  <SelectItem value="acabamento">Acabamento</SelectItem>
                  <SelectItem value="eletrica">Elétrica</SelectItem>
                  <SelectItem value="hidraulica">Hidráulica</SelectItem>
                  <SelectItem value="fundacao">Fundação</SelectItem>
                  <SelectItem value="estrutura">Estrutura</SelectItem>
                  <SelectItem value="terraplenagem">Terraplenagem</SelectItem>
                  <SelectItem value="corretagem">Corretagem</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} /></div>
            <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="col-span-2"><Label>Endereço</Label><Input value={form.endereco} onChange={e => setForm(f => ({ ...f, endereco: e.target.value }))} /></div>
            <div className="col-span-2">
              <Label>Regime Tributário</Label>
              <Select
                value={form.regime_tributario}
                onValueChange={v => {
                  const gera = ['simples_nacional_regular', 'simples_nacional_hibrido', 'cbs_ibs'].includes(v);
                  setForm(f => ({ ...f, regime_tributario: v, gera_credito_fiscal: gera }));
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="simples_nacional_normal">Simples Nacional Normal</SelectItem>
                  <SelectItem value="simples_nacional_regular">Simples Nacional Regular</SelectItem>
                  <SelectItem value="simples_nacional_hibrido">Simples Nacional Híbrido</SelectItem>
                  <SelectItem value="cbs_ibs">CBS/IBS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 flex items-center gap-2 bg-slate-50 rounded-md px-3 py-2.5 border border-slate-200">
              <input
                type="checkbox"
                id="gera-credito"
                checked={!!form.gera_credito_fiscal}
                onChange={e => setForm(f => ({ ...f, gera_credito_fiscal: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-[#E07B39] focus:ring-[#E07B39]"
              />
              <label htmlFor="gera-credito" className="text-sm text-slate-700 cursor-pointer">
                Gera crédito fiscal {form.gera_credito_fiscal && <span className="text-green-600 font-medium">(gera crédito)</span>}
              </label>
            </div>
            <div><Label>Cidade</Label><Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} /></div>
            <div><Label>Estado</Label><Input value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} /></div>
            <div className="col-span-2"><Label>Responsável de Contato</Label><Input value={form.contato_responsavel} onChange={e => setForm(f => ({ ...f, contato_responsavel: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MergeFornecedoresDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        fornecedores={filtered}
        onMerged={loadData}
      />
    </div>
  );
}