import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, FileText, Check, X, UserPlus } from 'lucide-react';
import CompradorQuickDialog from '@/components/compradores/CompradorQuickDialog';
import MoneyInput from '@/components/ui/money-input';
import ReforcosSection from '@/components/propostas/ReforcosSection';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';

const emptyForm = {
  unidade_id: '', empreendimento_id: '', comprador_id: '', corretor_id: '',
  valor_proposta: 0, valor_entrada: 0, num_parcelas: '', valor_parcela: 0, saldo_restante: 0,
  reforcos: [], indice_id: '', data_proposta: '', status: 'pendente', observacoes: ''
};

export default function Propostas() {
  const [items, setItems] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [compradores, setCompradores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filterStatus, setFilterStatus] = useState('all');
  const [compDialogOpen, setCompDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [props, unis, emps, comps] = await Promise.all([
        base44.entities.Proposta.list('-created_date', 200),
        base44.entities.Unidade.list('-created_date', 500),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Comprador.list('-created_date', 200),
      ]);
      setItems(props);
      setUnidades(unis);
      setEmpreendimentos(emps);
      setCompradores(comps);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm({ ...emptyForm, data_proposta: new Date().toISOString().split('T')[0] }); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => {
    setForm({ ...emptyForm, ...item, data_proposta: item.data_proposta?.split('T')[0] || '', valor_proposta: item.valor_proposta || 0, valor_entrada: item.valor_entrada || 0, num_parcelas: item.num_parcelas || '', valor_parcela: item.valor_parcela || 0, saldo_restante: item.saldo_restante || 0, reforcos: item.reforcos || [] });
    setEditing(item); setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const user = await base44.auth.me();
      if (!user?.empresa_id) {
        toast({ variant: 'destructive', description: 'Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar.' });
        return;
      }
      const payload = {
        ...form,
        empresa_id: user.empresa_id,
        valor_proposta: Number(form.valor_proposta) || 0,
        valor_entrada: Number(form.valor_entrada) || 0,
        num_parcelas: Number(form.num_parcelas) || 0,
        valor_parcela: Number(form.valor_parcela) || 0,
        saldo_restante: (Number(form.valor_proposta) || 0) - (Number(form.num_parcelas) || 0) * (Number(form.valor_parcela) || 0) - (form.reforcos || []).reduce((s, r) => s + (Number(r.valor) || 0), 0),
        reforcos: (form.reforcos || []).map(r => ({ valor: Number(r.valor) || 0, data_pagamento: r.data_pagamento || '' })),
      };
      const uni = unidades.find(u => u.id === form.unidade_id);
      if (uni) {
        payload.empreendimento_id = uni.empreendimento_id;
      }
      if (editing) await base44.entities.Proposta.update(editing.id, payload);
      else await base44.entities.Proposta.create(payload);
      setDialogOpen(false);
      await loadData();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao salvar proposta: ' + (e.message || '') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir esta proposta?')) return;
    await base44.entities.Proposta.delete(id);
    loadData();
  };

  const handleApprove = async (item) => {
    const existingContratos = await base44.entities.Contrato.list('-created_date', 500);
    const ano = new Date().getFullYear();
    const nums = existingContratos.map(c => { const m = (c.numero_contrato || '').match(/^(\d+)\./); return m ? parseInt(m[1], 10) : 0; });
    const nextSeq = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
    const contratoNum = `${String(nextSeq).padStart(5, '0')}.${ano}`;
    await base44.entities.Contrato.create({
      numero_contrato: contratoNum,
      unidade_id: item.unidade_id,
      empreendimento_id: item.empreendimento_id || '',
      comprador_id: item.comprador_id,
      proposta_id: item.id,
      valor_total: Number(item.valor_proposta) || 0,
      valor_entrada: Number(item.valor_entrada) || 0,
      num_parcelas: Number(item.num_parcelas) || 0,
      valor_parcela: Number(item.valor_parcela) || 0,
      saldo_restante: Number(item.saldo_restante) || 0,
      indice_id: item.indice_id || '',
      carencia_meses: 0,
      reforcos: item.reforcos || [],
      status: 'aguardando_assinatura',
    });
    if (item.unidade_id) {
      await base44.entities.Unidade.update(item.unidade_id, { status: 'vendido' });
    }
    await base44.entities.Proposta.update(item.id, { status: 'convertida_contrato' });
    loadData();
  };

  const handleReject = async (item) => {
    await base44.entities.Proposta.update(item.id, { status: 'rejeitada' });
    loadData();
  };

  const handleCompSaved = (novoComp) => {
    setCompradores(prev => [...prev, novoComp]);
    setForm(f => ({ ...f, comprador_id: novoComp.id }));
  };

  const filtered = items.filter(p => filterStatus === 'all' || p.status === filterStatus);
  const uniLabel = (uid) => { const u = unidades.find(x => x.id === uid); return u ? `${u.numero} (${empreendimentos.find(e => e.id === u.empreendimento_id)?.nome || ''})` : '—'; };
  const compLabel = (cid) => compradores.find(c => c.id === cid)?.nome || '—';

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Propostas</h1>
          <p className="text-slate-500 text-sm mt-1">Gestão de propostas de venda</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Nova Proposta
        </Button>
      </div>

      <Select value={filterStatus} onValueChange={setFilterStatus}>
        <SelectTrigger className="w-48 mb-4"><SelectValue placeholder="Status" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos Status</SelectItem>
          <SelectItem value="pendente">Pendente</SelectItem>
          <SelectItem value="aprovada">Aprovada</SelectItem>
          <SelectItem value="rejeitada">Rejeitada</SelectItem>
          <SelectItem value="convertida_contrato">Convertida</SelectItem>
        </SelectContent>
      </Select>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhuma proposta cadastrada.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Data</th>
                <th className="text-left px-4 py-2">Unidade</th>
                <th className="text-left px-4 py-2">Comprador</th>
                <th className="text-right px-4 py-2">Valor</th>
                <th className="text-right px-4 py-2">Entrada</th>
                <th className="text-right px-4 py-2">Parcelas</th>
                <th className="text-center px-4 py-2">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 text-slate-500">{formatDate(p.data_proposta)}</td>
                  <td className="px-4 py-2 font-medium text-slate-700">{uniLabel(p.unidade_id)}</td>
                  <td className="px-4 py-2 text-slate-500">{compLabel(p.comprador_id)}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.valor_proposta)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{formatCurrency(p.valor_entrada)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{p.num_parcelas || '—'}</td>
                  <td className="px-4 py-2 text-center"><span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[p.status]}`}>{statusLabels[p.status]}</span></td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1 justify-end">
                      {p.status === 'pendente' && (
                        <>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleApprove(p)} title="Aprovar"><Check className="w-3.5 h-3.5 text-green-500" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleReject(p)} title="Rejeitar"><X className="w-3.5 h-3.5 text-red-400" /></Button>
                        </>
                      )}
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(p)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(p.id)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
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
          <DialogHeader><DialogTitle>{editing ? 'Editar Proposta' : 'Nova Proposta'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Unidade *</Label>
              <Select value={form.unidade_id} onValueChange={v => setForm(f => ({ ...f, unidade_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>
                  {unidades.filter(u => u.status !== 'vendido' || u.id === form.unidade_id).map(u => <SelectItem key={u.id} value={u.id}>{u.numero} — {empreendimentos.find(e => e.id === u.empreendimento_id)?.nome || ''}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Comprador *</Label>
              <div className="flex gap-1">
                <Select value={form.comprador_id} onValueChange={v => setForm(f => ({ ...f, comprador_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                  <SelectContent>{compradores.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                </Select>
                <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => setCompDialogOpen(true)}>
                  <UserPlus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div><Label>Valor da Proposta *</Label><MoneyInput value={form.valor_proposta} onChange={v => setForm(f => ({ ...f, valor_proposta: v }))} /></div>
            <div><Label>Valor de Entrada</Label><MoneyInput value={form.valor_entrada} onChange={v => setForm(f => ({ ...f, valor_entrada: v }))} /></div>
            <div><Label>Nº de Parcelas</Label><Input type="number" value={form.num_parcelas} onChange={e => setForm(f => ({ ...f, num_parcelas: e.target.value }))} /></div>
            <div><Label>Valor da Parcela</Label><MoneyInput value={form.valor_parcela} onChange={v => setForm(f => ({ ...f, valor_parcela: v }))} /></div>
            <ReforcosSection reforcos={form.reforcos || []} onChange={arr => setForm(f => ({ ...f, reforcos: arr }))} />
            <div><Label>Saldo Restante (pago/financiado)</Label><MoneyInput value={(Number(form.valor_proposta) || 0) - (Number(form.num_parcelas) || 0) * (Number(form.valor_parcela) || 0) - (form.reforcos || []).reduce((s, r) => s + (Number(r.valor) || 0), 0)} disabled /></div>
            <div>
              <Label>Índice de Atualização</Label>
              <Select value={form.indice_id} onValueChange={v => setForm(f => ({ ...f, indice_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCC">INCC</SelectItem>
                  <SelectItem value="IPCA">IPCA</SelectItem>
                  <SelectItem value="IGP-M">IGP-M</SelectItem>
                  <SelectItem value="SELIC">SELIC</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Data da Proposta</Label><Input type="date" value={form.data_proposta} onChange={e => setForm(f => ({ ...f, data_proposta: e.target.value }))} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="aprovada">Aprovada</SelectItem>
                  <SelectItem value="rejeitada">Rejeitada</SelectItem>
                  <SelectItem value="convertida_contrato">Convertida</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>Observações</Label><Textarea rows={2} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">{saving ? 'Salvando...' : 'Salvar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CompradorQuickDialog
        open={compDialogOpen}
        onOpenChange={setCompDialogOpen}
        onSaved={handleCompSaved}
      />
    </div>
  );
}