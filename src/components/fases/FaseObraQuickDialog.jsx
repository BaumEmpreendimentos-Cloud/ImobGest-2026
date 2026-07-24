import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';

export default function FaseObraQuickDialog({ open, onOpenChange, onSaved, fasesAtuais = [] }) {
  const [nome, setNome] = useState('');
  const [ativa, setAtiva] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const reset = () => { setNome(''); setAtiva(true); };

  const handleSave = async () => {
    if (!nome.trim()) {
      toast({ title: 'Informe o nome da etapa', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const maxCodigo = (fasesAtuais || []).reduce((m, f) => Math.max(m, Number(f.codigo) || 0), 0);
      const nova = await base44.entities.FaseObra.create({
        nome: nome.trim(),
        ativa,
        codigo: maxCodigo + 1,
      });
      toast({ title: 'Etapa criada com sucesso!' });
      onSaved?.(nova);
      reset();
      onOpenChange(false);
    } catch (e) {
      toast({ title: 'Erro ao criar etapa', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1B3A5C]">
            <Plus className="w-4 h-4" /> Nova Etapa da Obra
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <div>
            <Label>Nome *</Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoFocus
              placeholder="Ex.: Fundação, Estrutura, Acabamento..."
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={ativa} onCheckedChange={setAtiva} />
            <span>Etapa ativa</span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Salvando...</> : 'Criar Etapa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}