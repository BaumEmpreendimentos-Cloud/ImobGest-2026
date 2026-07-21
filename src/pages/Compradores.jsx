import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Users, Phone, Mail } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/lib/AuthContext';

const emptyForm = {
  nome: '', cpf_cnpj: '', data_nascimento: '', tipo_documento_identidade: '', numero_documento_identidade: '', orgao_expedidor: '',
  email: '', telefone: '',
  endereco: '', numero_endereco: '', complemento: '', bairro: '', cep: '', cidade: '', estado: '',
  estado_civil: '', regime_bens: '',
  conjuge_nome: '', conjuge_cpf: '', conjuge_data_nascimento: '', conjuge_tipo_documento: '', conjuge_numero_documento: '',
  profissao: '', renda: '', observacoes: ''
};

export default function Compradores() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Comprador.list('-created_date', 200);
      setItems(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => { setForm({ ...emptyForm, ...item, renda: item.renda || '' }); setEditing(item); setDialogOpen(true); };

  const handleSave = async () => {
    const payload = { ...form, renda: Number(form.renda) || 0 };
    if (editing) {
      await base44.entities.Comprador.update(editing.id, payload);
      setDialogOpen(false);
      loadData();
      return;
    }
    if (!user?.empresa_id) {
      alert('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar.');
      return;
    }
    // Criação com UI otimista (inclusão instantânea + rollback em erro)
    const fullPayload = { ...payload, empresa_id: user.empresa_id };
    const tempId = `temp_${Date.now()}`;
    const optimistic = { ...fullPayload, id: tempId, created_date: new Date().toISOString() };
    setItems(prev => [optimistic, ...prev]);
    setDialogOpen(false);
    try {
      const created = await base44.entities.Comprador.create(fullPayload);
      setItems(prev => prev.map(c => c.id === tempId ? (created || optimistic) : c));
    } catch (e) {
      setItems(prev => prev.filter(c => c.id !== tempId));
      alert('Erro ao cadastrar comprador.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este comprador?')) return;
    const snapshot = items;
    setItems(prev => prev.filter(c => c.id !== id));
    try {
      await base44.entities.Comprador.delete(id);
    } catch (e) {
      setItems(snapshot);
      alert('Erro ao excluir comprador.');
    }
  };

  const filtered = items.filter(c =>
    !search || c.nome?.toLowerCase().includes(search.toLowerCase()) || c.cpf_cnpj?.includes(search)
  );

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Compradores</h1>
          <p className="text-slate-500 text-sm mt-1">Cadastro e gestão de compradores</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Novo Comprador
        </Button>
      </div>

      <Input placeholder="Buscar por nome ou CPF/CNPJ..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs mb-4" />

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum comprador cadastrado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(c => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#1B3A5C] flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-medium">{c.nome?.charAt(0)?.toUpperCase() || '?'}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{c.nome}</p>
                    <p className="text-xs text-slate-400">{c.cpf_cnpj}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(c)}><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(c.id)}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-500">
                {c.telefone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {c.telefone}</span>}
                {c.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {c.email}</span>}
                {c.renda > 0 && <span className="text-slate-400">Renda: {formatCurrency(c.renda)}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Comprador' : 'Novo Comprador'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Nome / Razão Social *</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
            <div><Label>CPF / CNPJ *</Label><Input value={form.cpf_cnpj} onChange={e => setForm(f => ({ ...f, cpf_cnpj: e.target.value }))} /></div>
            <div><Label>Data de Nascimento</Label><Input type="date" value={form.data_nascimento || ''} onChange={e => setForm(f => ({ ...f, data_nascimento: e.target.value }))} /></div>
            <div>
              <Label>Tipo de Documento de Identidade</Label>
              <Select value={form.tipo_documento_identidade || ''} onValueChange={v => setForm(f => ({ ...f, tipo_documento_identidade: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="rg">RG</SelectItem>
                  <SelectItem value="cnh">CNH</SelectItem>
                  <SelectItem value="passaporte">Passaporte</SelectItem>
                  <SelectItem value="rne">RNE</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Número do Documento</Label><Input value={form.numero_documento_identidade || ''} onChange={e => setForm(f => ({ ...f, numero_documento_identidade: e.target.value }))} /></div>
            <div><Label>Órgão Expedidor / UF</Label><Input value={form.orgao_expedidor || ''} onChange={e => setForm(f => ({ ...f, orgao_expedidor: e.target.value }))} /></div>
            <div><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} /></div>
            <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1"><p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Endereço</p></div>
            <div className="col-span-2"><Label>Logradouro</Label><Input value={form.endereco || ''} onChange={e => setForm(f => ({ ...f, endereco: e.target.value }))} /></div>
            <div><Label>Número</Label><Input value={form.numero_endereco || ''} onChange={e => setForm(f => ({ ...f, numero_endereco: e.target.value }))} /></div>
            <div><Label>Complemento</Label><Input value={form.complemento || ''} onChange={e => setForm(f => ({ ...f, complemento: e.target.value }))} /></div>
            <div><Label>Bairro</Label><Input value={form.bairro || ''} onChange={e => setForm(f => ({ ...f, bairro: e.target.value }))} /></div>
            <div><Label>CEP</Label><Input value={form.cep || ''} onChange={e => setForm(f => ({ ...f, cep: e.target.value }))} /></div>
            <div><Label>Cidade</Label><Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} /></div>
            <div><Label>Estado</Label><Input value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} /></div>
            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1"><p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Estado Civil</p></div>
            <div>
              <Label>Estado Civil</Label>
              <Select value={form.estado_civil || ''} onValueChange={v => setForm(f => ({ ...f, estado_civil: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="solteiro">Solteiro(a)</SelectItem>
                  <SelectItem value="casado">Casado(a)</SelectItem>
                  <SelectItem value="divorciado">Divorciado(a)</SelectItem>
                  <SelectItem value="viuvo">Viúvo(a)</SelectItem>
                  <SelectItem value="uniao_estavel">União Estável</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(form.estado_civil === 'casado' || form.estado_civil === 'uniao_estavel') && (
              <div>
                <Label>Regime de Bens</Label>
                <Select value={form.regime_bens || ''} onValueChange={v => setForm(f => ({ ...f, regime_bens: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comunhao_parcial">Comunhão Parcial</SelectItem>
                    <SelectItem value="comunhao_universal">Comunhão Universal</SelectItem>
                    <SelectItem value="separacao_bens">Separação de Bens</SelectItem>
                    <SelectItem value="participacao_final">Participação Final nos Aquestos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {(form.estado_civil === 'casado' || form.estado_civil === 'uniao_estavel') && (
              <div className="col-span-2 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-4">
                <p className="text-xs font-semibold text-[#1B3A5C] uppercase tracking-wide">Dados do Cônjuge</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2"><Label>Nome do Cônjuge</Label><Input value={form.conjuge_nome || ''} onChange={e => setForm(f => ({ ...f, conjuge_nome: e.target.value }))} /></div>
                  <div><Label>CPF do Cônjuge</Label><Input value={form.conjuge_cpf || ''} onChange={e => setForm(f => ({ ...f, conjuge_cpf: e.target.value }))} /></div>
                  <div><Label>Data de Nascimento</Label><Input type="date" value={form.conjuge_data_nascimento || ''} onChange={e => setForm(f => ({ ...f, conjuge_data_nascimento: e.target.value }))} /></div>
                  <div>
                    <Label>Tipo de Documento</Label>
                    <Select value={form.conjuge_tipo_documento || ''} onValueChange={v => setForm(f => ({ ...f, conjuge_tipo_documento: v }))}>
                      <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rg">RG</SelectItem>
                        <SelectItem value="cnh">CNH</SelectItem>
                        <SelectItem value="passaporte">Passaporte</SelectItem>
                        <SelectItem value="rne">RNE</SelectItem>
                        <SelectItem value="outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Número do Documento</Label><Input value={form.conjuge_numero_documento || ''} onChange={e => setForm(f => ({ ...f, conjuge_numero_documento: e.target.value }))} /></div>
                </div>
              </div>
            )}
            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1"><p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Dados Profissionais</p></div>
            <div><Label>Profissão</Label><Input value={form.profissao} onChange={e => setForm(f => ({ ...f, profissao: e.target.value }))} /></div>
            <div><Label>Renda Mensal</Label><MoneyInput value={form.renda} onChange={v => setForm(f => ({ ...f, renda: v }))} /></div>
            <div className="col-span-2"><Label>Observações</Label><Textarea rows={2} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} /></div>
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