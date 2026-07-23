import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';

function nowLocalInputValue() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
}

const emptyForm = { data: nowLocalInputValue(), texto: '' };

export default function ComentarioFormDialog({ open, onOpenChange, onSaved, empresaId }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm({ data: nowLocalInputValue(), texto: '' });
  }, [open]);

  const handleSave = async () => {
    if (!form.data || !form.texto.trim()) return;
    setSaving(true);
    try {
      const novo = await base44.entities.ComentarioFluxoCaixa.create({
        data: new Date(form.data).toISOString(),
        texto: form.texto.trim(),
        empresa_id: empresaId || undefined,
      });
      onSaved(novo);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar comentário: ' + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Comentário ao Fluxo de Caixa</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 py-2">
          <div>
            <Label>Data e Hora *</Label>
            <Input
              type="datetime-local"
              value={form.data}
              onChange={(e) => setForm((f) => ({ ...f, data: e.target.value }))}
            />
          </div>
          <div>
            <Label>Comentário *</Label>
            <Textarea
              rows={5}
              value={form.texto}
              onChange={(e) => setForm((f) => ({ ...f, texto: e.target.value }))}
              placeholder="Observação, decisão ou evento relevante..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.data || !form.texto.trim()} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Salvar Comentário
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}