import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Building2, Plus, Pencil, Power } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';

const PLANO_LABELS = {
  trial: 'Trial',
  basico: 'Básico',
  profissional: 'Profissional',
  enterprise: 'Enterprise'
};

export default function Empresas() {
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    nome: '', cnpj: '', email: '', telefone: '', cidade: '', estado: '', plano: 'trial', ativo: true, saldo_inicial_caixa: 0
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Empresa.list();
      setEmpresas(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ nome: '', cnpj: '', email: '', telefone: '', cidade: '', estado: '', plano: 'trial', ativo: true, saldo_inicial_caixa: 0 });
    setDialogOpen(true);
  };

  const openEdit = (e) => {
    setEditing(e);
    setForm({
      nome: e.nome || '', cnpj: e.cnpj || '', email: e.email || '', telefone: e.telefone || '',
      cidade: e.cidade || '', estado: e.estado || '', plano: e.plano || 'trial', ativo: e.ativo !== false,
      saldo_inicial_caixa: e.saldo_inicial_caixa || 0
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.nome) return;
    if (editing) {
      await base44.entities.Empresa.update(editing.id, form);
    } else {
      await base44.entities.Empresa.create(form);
    }
    setDialogOpen(false);
    load();
  };

  const toggleAtivo = async (e) => {
    await base44.entities.Empresa.update(e.id, { ativo: !e.ativo });
    load();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Empresas</h1>
            <p className="text-sm text-slate-500">Cadastro das empresas usuárias da plataforma</p>
          </div>
        </div>
        <Button onClick={openNew} className="bg-[#E07B39] hover:bg-[#c96a2e]">
          <Plus className="w-4 h-4" /> Nova Empresa
        </Button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-400">Carregando...</div>
        ) : empresas.length === 0 ? (
          <div className="p-10 text-center text-slate-400">Nenhuma empresa cadastrada.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">CNPJ</th>
                <th className="px-4 py-3 font-medium">Cidade/UF</th>
                <th className="px-4 py-3 font-medium">Plano</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {empresas.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{e.nome}</td>
                  <td className="px-4 py-3 text-slate-600">{e.cnpj || '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{[e.cidade, e.estado].filter(Boolean).join(' / ') || '-'}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{PLANO_LABELS[e.plano] || e.plano}</Badge></td>
                  <td className="px-4 py-3">
                    <Badge variant={e.ativo !== false ? 'success' : 'secondary'}>
                      {e.ativo !== false ? 'Ativa' : 'Inativa'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(e)} title="Editar">
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => toggleAtivo(e)} title={e.ativo !== false ? 'Desativar' : 'Ativar'}>
                        <Power className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Empresa' : 'Nova Empresa'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Nome *</Label>
              <Input value={form.nome} onChange={(ev) => setForm({ ...form, nome: ev.target.value })} />
            </div>
            <div>
              <Label>CNPJ</Label>
              <Input value={form.cnpj} onChange={(ev) => setForm({ ...form, cnpj: ev.target.value })} />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input value={form.telefone} onChange={(ev) => setForm({ ...form, telefone: ev.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>E-mail</Label>
              <Input type="email" value={form.email} onChange={(ev) => setForm({ ...form, email: ev.target.value })} />
            </div>
            <div>
              <Label>Cidade</Label>
              <Input value={form.cidade} onChange={(ev) => setForm({ ...form, cidade: ev.target.value })} />
            </div>
            <div>
              <Label>Estado</Label>
              <Input value={form.estado} onChange={(ev) => setForm({ ...form, estado: ev.target.value })} />
            </div>
            <div>
              <Label>Plano</Label>
              <Select value={form.plano} onValueChange={(v) => setForm({ ...form, plano: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="basico">Básico</SelectItem>
                  <SelectItem value="profissional">Profissional</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Saldo Inicial de Caixa</Label>
              <MoneyInput value={form.saldo_inicial_caixa} onChange={(v) => setForm({ ...form, saldo_inicial_caixa: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={save} className="bg-[#E07B39] hover:bg-[#c96a2e]">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}