import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

export default function TipoLancamentoAluguelFormDialog({ open, onOpenChange, onSave, editTipo }) {
  const [form, setForm] = useState({ nome: '', natureza: 'despesa' });

  useEffect(() => {
    if (open) {
      setForm({
        nome: editTipo?.nome || '',
        natureza: editTipo?.natureza || 'despesa',
      });
    }
  }, [open, editTipo]);

  const handleSubmit = () => {
    if (!form.nome.trim()) return;
    onSave({ nome: form.nome.trim(), natureza: form.natureza, ativo: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{editTipo ? 'Editar Tipo de Lançamento' : 'Novo Tipo de Lançamento'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Nome do Tipo *</Label>
            <Input value={form.nome} onChange={e => setForm(s => ({ ...s, nome: e.target.value }))} placeholder="Ex: Taxa de Condomínio" />
          </div>
          <div>
            <Label>Natureza</Label>
            <Select value={form.natureza} onValueChange={v => setForm(s => ({ ...s, natureza: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="receita">Receita</SelectItem>
                <SelectItem value="despesa">Despesa</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} className="bg-[#1B3A5C] hover:bg-[#152e47] text-white">
            {editTipo ? 'Salvar Alterações' : 'Criar Tipo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}