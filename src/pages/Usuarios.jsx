import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { PAGINAS_DISPONIVEIS, getBasePaths, ROLE_LABELS } from '@/lib/acesso';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { UserCog, Plus, Pencil, Trash2 } from 'lucide-react';

const ROLE_VARIANT = {
  admin: 'default',
  gestor: 'success',
  financeiro: 'secondary',
  corretor: 'outline',
  usuario: 'outline'
};

export default function Usuarios() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ role: 'usuario', empresa_id: '', paginas_extras: [], telefone: '' });
  const [inviteForm, setInviteForm] = useState({ nome: '', email: '', role: 'usuario', empresa_id: '' });
  const [inviting, setInviting] = useState(false);
  const [inviteErro, setInviteErro] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const e = isAdmin ? await base44.entities.Empresa.list() : [];
      setEmpresas(e);
      const resp = await base44.functions.invoke('listar-usuarios');
      const ativos = (resp.data?.users || []).map((u) => ({ ...u, pendente: false }));
      const convites = await base44.entities.Convite.filter({ status: 'pendente' });
      const pendentes = convites.map((c) => ({
        id: c.id,
        email: c.email,
        full_name: c.nome || c.email,
        role: c.role,
        empresa_id: c.empresa_id,
        paginas_extras: c.paginas_extras || [],
        pendente: true
      }));
      setUsers([...ativos, ...pendentes]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const empresaNome = (id) => (empresas.find((e) => e.id === id)?.nome) || '-';

  const rolesDisponiveis = isAdmin
    ? ['admin', 'gestor', 'financeiro', 'usuario', 'corretor']
    : ['financeiro', 'usuario', 'corretor'];

  const openEdit = (u) => {
    setEditing(u);
    setForm({ role: u.role || 'usuario', empresa_id: u.empresa_id || '', paginas_extras: u.paginas_extras || [], telefone: u.telefone || '' });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    const payload = { role: form.role, paginas_extras: form.paginas_extras, telefone: form.telefone };
    if (isAdmin) payload.empresa_id = form.empresa_id;
    await base44.functions.invoke('link-usuario', { id: editing.id, ...payload });
    setEditOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.pendente) {
        await base44.entities.Convite.delete(deleteTarget.id);
      } else {
        const resp = await base44.functions.invoke('excluir-usuario', { id: deleteTarget.id });
        if (resp.data?.error) throw new Error(resp.data.error);
      }
      setDeleteTarget(null);
      load();
    } catch (e) {
      alert(e?.message || 'Não foi possível excluir o usuário.');
    } finally {
      setDeleting(false);
    }
  };

  const doInvite = async () => {
    if (!inviteForm.email) return;
    setInviteErro('');
    setInviting(true);
    try {
      const empId = isAdmin ? inviteForm.empresa_id : currentUser.empresa_id;
      if (!empId) {
        setInviteErro('Selecione a empresa do convidado.');
        return;
      }
      // não-admin só pode convidar na role base 'user'; o perfil final é aplicado após o cadastro
      const inviteRole = isAdmin ? inviteForm.role : 'user';
      await base44.users.inviteUser(inviteForm.email, inviteRole);
      // Cria o convite que será aplicado quando o convidado se cadastrar
      await base44.entities.Convite.create({
        empresa_id: empId,
        email: inviteForm.email,
        nome: inviteForm.nome,
        role: inviteForm.role,
        paginas_extras: [],
        status: 'pendente',
        convidado_por: currentUser.id
      });
      setInviteOpen(false);
      setInviteForm({ nome: '', email: '', role: 'usuario', empresa_id: '' });
      load();
    } catch (e) {
      setInviteErro(e?.response?.data?.error || e?.message || 'Não foi possível convidar o usuário.');
    } finally {
      setInviting(false);
    }
  };

  const toggleExtra = (path) => {
    setForm((f) => {
      const has = f.paginas_extras.includes(path);
      return { ...f, paginas_extras: has ? f.paginas_extras.filter((p) => p !== path) : [...f.paginas_extras, path] };
    });
  };

  const baseDoPerfil = getBasePaths(form.role);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
            <UserCog className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Usuários</h1>
            <p className="text-sm text-slate-500">
              {isAdmin ? 'Gestão de usuários de todas as empresas' : 'Gestão de usuários da sua empresa'}
            </p>
          </div>
        </div>
        <Button onClick={() => { setInviteErro(''); setInviteOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e]">
          <Plus className="w-4 h-4" /> Convidar Usuário
        </Button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-400">Carregando...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-slate-400">Nenhum usuário encontrado.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Perfil</th>
                {isAdmin && <th className="px-4 py-3 font-medium">Empresa</th>}
                <th className="px-4 py-3 font-medium">Páginas extras</th>
                <th className="px-4 py-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{u.full_name || '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={ROLE_VARIANT[u.role] || 'outline'}>{ROLE_LABELS[u.role] || u.role}</Badge>
                    {u.pendente && <Badge variant="outline" className="ml-2 text-amber-600 border-amber-300">Pendente</Badge>}
                  </td>
                  {isAdmin && <td className="px-4 py-3 text-slate-600">{empresaNome(u.empresa_id)}</td>}
                  <td className="px-4 py-3 text-slate-600">{(u.paginas_extras || []).length}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!u.pendente && (
                        <Button variant="ghost" size="icon" onClick={() => openEdit(u)} title="Editar">
                          <Pencil className="w-4 h-4" />
                        </Button>
                      )}
                      {u.id !== currentUser?.id && (
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(u)} title="Excluir" className="text-red-600 hover:text-red-700">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Editar usuário */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Usuário — {editing?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Perfil de Acesso</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v, paginas_extras: [] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {rolesDisponiveis.map((r) => (
                      <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isAdmin && (
                <div>
                  <Label>Empresa</Label>
                  <Select value={form.empresa_id} onValueChange={(v) => setForm({ ...form, empresa_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {empresas.map((e) => (
                        <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div>
              <Label>WhatsApp / Telefone</Label>
              <Input
                value={form.telefone || ''}
                onChange={(ev) => setForm({ ...form, telefone: ev.target.value })}
                placeholder="(11) 99999-9999"
                inputMode="tel"
              />
              <p className="text-[11px] text-slate-500 mt-1">Usado nos lembretes automáticos da Agenda.</p>
            </div>

            <div>
              <Label>Páginas extras (além do padrão do perfil)</Label>
              <p className="text-xs text-slate-500 mb-2">Marque as páginas adicionais que este usuário poderá acessar.</p>
              <div className="grid grid-cols-2 gap-2 border rounded-lg p-3 bg-slate-50">
                {PAGINAS_DISPONIVEIS.map((p) => {
                  const noBase = baseDoPerfil.includes(p.path);
                  const checked = noBase || form.paginas_extras.includes(p.path);
                  return (
                    <label key={p.path} className={`flex items-center gap-2 text-sm ${noBase ? 'opacity-50' : ''}`}>
                      <Checkbox
                        checked={checked}
                        disabled={noBase}
                        onCheckedChange={() => !noBase && toggleExtra(p.path)}
                      />
                      <span>{p.label}</span>
                      {noBase && <span className="text-[10px] text-slate-400">(padrão)</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={saveEdit} className="bg-[#E07B39] hover:bg-[#c96a2e]">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convidar usuário */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar Usuário</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Nome</Label>
              <Input value={inviteForm.nome} onChange={(ev) => setInviteForm({ ...inviteForm, nome: ev.target.value })} placeholder="Nome do usuário" />
            </div>
            <div>
              <Label>E-mail</Label>
              <Input type="email" value={inviteForm.email} onChange={(ev) => setInviteForm({ ...inviteForm, email: ev.target.value })} placeholder="email@empresa.com" />
            </div>
            <div>
              <Label>Perfil</Label>
              <Select value={inviteForm.role} onValueChange={(v) => setInviteForm({ ...inviteForm, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {rolesDisponiveis.map((r) => (
                    <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {isAdmin && (
              <div>
                <Label>Empresa</Label>
                <Select value={inviteForm.empresa_id} onValueChange={(v) => setInviteForm({ ...inviteForm, empresa_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {empresas.map((e) => (
                      <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {!isAdmin && (
              <p className="text-xs text-slate-500">O usuário será vinculado à sua empresa.</p>
            )}
            <p className="text-xs text-slate-500">O usuário receberá um e-mail de convite para definir sua senha e acessar o sistema no primeiro acesso.</p>
            {inviteErro && <p className="text-xs text-red-600">{inviteErro}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)} disabled={inviting}>Cancelar</Button>
            <Button onClick={doInvite} disabled={inviting} className="bg-[#E07B39] hover:bg-[#c96a2e]">
              {inviting ? 'Convidando...' : 'Convidar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Excluir usuário */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Excluir usuário</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600">
            Tem certeza que deseja excluir <span className="font-medium">{deleteTarget?.email}</span>?
            {deleteTarget?.pendente
              ? ' O convite pendente será removido.'
              : ' O usuário perderá o acesso ao sistema.'}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancelar</Button>
            <Button onClick={handleDelete} disabled={deleting} className="bg-red-600 hover:bg-red-700">
              {deleting ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}