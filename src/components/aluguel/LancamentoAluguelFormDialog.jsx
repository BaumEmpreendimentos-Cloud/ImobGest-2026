import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';

export default function LancamentoAluguelFormDialog({ open, onOpenChange, tipos, editLanc, onSave, onAddTipo }) {
  const [form, setForm] = useState({ tipo_nome: '', natureza: 'despesa', valor: '', data: '', comentario: '' });

  useEffect(() => {
    if (editLanc) {
      setForm({
        tipo_nome: editLanc.tipo_nome || '',
        natureza: editLanc.natureza || 'despesa',
        valor: editLanc.valor || '',
        data: editLanc.data || '',
        comentario: editLanc.comentario || '',
      });
    } else {
      setForm({ tipo_nome: '', natureza: 'despesa', valor: '', data: '', comentario: '' });
    }
  }, [editLanc, open]);

  const upd = (f, v) => setForm(s => ({ ...s, [f]: v }));

  const handleSubmit = () => {
    if (!form.tipo_nome || !form.valor || !form.data) return;
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editLanc ? 'Editar Lançamento' : 'Novo Lançamento'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Tipo de Lançamento *</Label>
            <div className="flex gap-2">
              <Select value={form.tipo_nome} onValueChange={v => {
                const t = tipos.find(t => t.nome === v);
                upd('tipo_nome', v);
                if (t) upd('natureza', t.natureza);
              }}>
                <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                <SelectContent>
                  {tipos.map(t => (
                    <SelectItem key={t.nome} value={t.nome}>
                      {t.nome} ({t.natureza === 'receita' ? 'Receita' : 'Despesa'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="icon" onClick={onAddTipo} title="Novo tipo">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div>
            <Label>Natureza</Label>
            <Select value={form.natureza} onValueChange={v => upd('natureza', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="receita">Receita</SelectItem>
                <SelectItem value="despesa">Despesa</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Valor *</Label>
              <MoneyInput value={form.valor} onChange={v => upd('valor', v)} />
            </div>
            <div>
              <Label>Data *</Label>
              <Input type="date" value={form.data} onChange={e => upd('data', e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Comentário (máx. 100 caracteres)</Label>
            <Textarea rows={2} maxLength={100} value={form.comentario} onChange={e => upd('comentario', e.target.value)} placeholder="Observação sobre o lançamento" />
            <p className="text-xs text-slate-400 text-right mt-1">{(form.comentario || '').length}/100</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}