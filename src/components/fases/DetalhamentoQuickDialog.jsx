import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { getEmpresaId } from '@/lib/empresaContext';

export default function DetalhamentoQuickDialog({ open, onOpenChange, onSaved, fasesObra = [], faseObraIdPreset = '' }) {
  const [faseId, setFaseId] = useState('');
  const [nome, setNome] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) setFaseId(faseObraIdPreset || '');
  }, [open, faseObraIdPreset]);

  const reset = () => { setNome(''); setFaseId(faseObraIdPreset || ''); };

  const handleSave = async () => {
    if (!faseId) {
      toast({ title: 'Selecione a etapa da obra', variant: 'destructive' });
      return;
    }
    if (!nome.trim()) {
      toast({ title: 'Informe o nome do detalhamento', variant: 'destructive' });
      return;
    }
    const fase = fasesObra.find(f => f.id === faseId);
    setSaving(true);
    try {
      const novo = await base44.entities.DetalhamentoFase.create({
        empresa_id: fase?.empresa_id || getEmpresaId() || '',
        fase_obra_id: faseId,
        fase_obra_nome: fase?.nome || '',
        fase_obra_codigo: fase?.codigo,
        nome: nome.trim(),
        tipo: 'Despesa',
        ativo: true,
      });
      toast({ title: 'Detalhamento criado com sucesso!' });
      onSaved?.(novo);
      reset();
      onOpenChange(false);
    } catch (e) {
      toast({ title: 'Erro ao criar detalhamento', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1B3A5C]">
            <Plus className="w-4 h-4" /> Novo Detalhamento
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <div>
            <Label>Etapa da Obra *</Label>
            <Select value={faseId} onValueChange={setFaseId} disabled={!!faseObraIdPreset}>
              <SelectTrigger><SelectValue placeholder="Selecione a etapa..." /></SelectTrigger>
              <SelectContent>
                {fasesObra.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Nome do Detalhamento *</Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoFocus={!faseObraIdPreset}
              placeholder="Ex.: Lajes, Pilares, Alvenaria..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Salvando...</> : 'Criar Detalhamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}