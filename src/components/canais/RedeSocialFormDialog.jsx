import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getEmpresaId } from '@/lib/empresaContext';
import { REDE_LABELS } from '@/lib/whatsapp';

const vazio = { rede: 'instagram', perfil: '', url: '', responsavel_nome: '', observacao: '', ativo: true };

export default function RedeSocialFormDialog({ open, onOpenChange, rede, user, onSaved }) {
  const [form, setForm] = useState(vazio);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(rede ? { ...vazio, ...rede } : vazio);
  }, [open, rede]);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const salvar = async () => {
    if (!form.perfil.trim()) { alert('Informe o perfil ou @usuário.'); return; }
    setSaving(true);
    try {
      const payload = {
        empresa_id: rede?.empresa_id || getEmpresaId() || user?.empresa_id || undefined,
        rede: form.rede,
        perfil: form.perfil.trim(),
        url: form.url.trim(),
        responsavel_nome: form.responsavel_nome,
        observacao: form.observacao,
        ativo: form.ativo,
      };
      if (rede?.id) await base44.entities.RedeSocial.update(rede.id, payload);
      else await base44.entities.RedeSocial.create(payload);
      onOpenChange(false);
      onSaved();
    } catch (e) {
      alert('Erro ao salvar: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{rede ? 'Editar Rede Social' : 'Nova Rede Social'}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-2">
          <div>
            <Label>Rede</Label>
            <Select value={form.rede} onValueChange={(v) => set('rede', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(REDE_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Perfil <span className="text-red-500">*</span></Label>
            <Input value={form.perfil} onChange={(e) => set('perfil', e.target.value)} placeholder="@incorporadora" />
          </div>
          <div className="col-span-2">
            <Label>Link do perfil</Label>
            <Input value={form.url} onChange={(e) => set('url', e.target.value)} placeholder="https://instagram.com/..." />
          </div>
          <div className="col-span-2">
            <Label>Responsável pelo conteúdo</Label>
            <Input
              value={form.responsavel_nome}
              onChange={(e) => set('responsavel_nome', e.target.value)}
              placeholder="Quem cuida das postagens"
            />
          </div>
          <div className="col-span-2">
            <Label>Observação</Label>
            <Textarea rows={2} value={form.observacao} onChange={(e) => set('observacao', e.target.value)} />
          </div>
          <div className="col-span-2 flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
            <p className="text-sm text-slate-700">Perfil ativo</p>
            <Switch checked={form.ativo} onCheckedChange={(v) => set('ativo', v)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}