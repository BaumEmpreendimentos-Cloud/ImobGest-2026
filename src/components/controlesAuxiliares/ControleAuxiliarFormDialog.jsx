import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import MoneyInput from '@/components/ui/money-input';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import FornecedorQuickDialog from '@/components/fornecedores/FornecedorQuickDialog';
import { getEmpresaId } from '@/lib/empresaContext';

export default function ControleAuxiliarFormDialog({ open, onClose, onSaved, empreendimentoId, detalhamentos, fornecedores, editing }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    nome: '',
    detalhamento_id: '',
    fornecedor_id: '',
    valor_orcado: 0,
  });
  const [saving, setSaving] = useState(false);
  const [fornDialogOpen, setFornDialogOpen] = useState(false);
  const [fornList, setFornList] = useState(fornecedores);

  useEffect(() => {
    if (editing) {
      setForm({
        nome: editing.nome || '',
        detalhamento_id: editing.detalhamento_id || '',
        fornecedor_id: editing.fornecedor_id || '',
        valor_orcado: editing.valor_orcado || 0,
      });
    } else {
      setForm({ nome: '', detalhamento_id: '', fornecedor_id: '', valor_orcado: 0 });
    }
  }, [editing, open]);

  useEffect(() => {
    setFornList(fornecedores);
  }, [fornecedores]);

  const handleSubmit = async () => {
    if (!form.nome.trim()) {
      toast({ title: 'Informe o nome do controle', variant: 'destructive' });
      return;
    }
    if (!form.detalhamento_id) {
      toast({ title: 'Selecione um insumo', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const det = detalhamentos.find(d => d.id === form.detalhamento_id);
      const forn = fornecedores.find(f => f.id === form.fornecedor_id);
      const empresaId = getEmpresaId();
      const payload = {
        nome: form.nome.trim(),
        empreendimento_id: empreendimentoId,
        detalhamento_id: form.detalhamento_id,
        detalhamento_nome: det?.nome || '',
        fornecedor_id: form.fornecedor_id || null,
        fornecedor_nome: forn?.nome || '',
        valor_orcado: Number(form.valor_orcado) || 0,
        empresa_id: empresaId || null,
        ativo: true,
      };
      if (editing) {
        await base44.entities.ControleAuxiliar.update(editing.id, payload);
        toast({ title: 'Controle atualizado com sucesso' });
      } else {
        await base44.entities.ControleAuxiliar.create(payload);
        toast({ title: 'Controle criado com sucesso' });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast({ title: 'Erro ao salvar controle', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Controle Auxiliar' : 'Novo Controle Auxiliar'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Nome do Controle *</Label>
              <Input
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex: Mão de Obra da Categoria Pintura"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Insumo *</Label>
              <SearchableSelect
                value={form.detalhamento_id}
                onValueChange={(v) => setForm({ ...form, detalhamento_id: v })}
                options={detalhamentos.map(d => ({ value: d.id, label: d.nome }))}
                placeholder="Selecione um insumo..."
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Fornecedor</Label>
                <Button type="button" variant="ghost" size="sm" className="h-6 text-xs text-[#1B3A5C]" onClick={() => setFornDialogOpen(true)}>
                  <Plus className="w-3 h-3 mr-1" /> Novo
                </Button>
              </div>
              <SearchableSelect
                value={form.fornecedor_id}
                onValueChange={(v) => setForm({ ...form, fornecedor_id: v })}
                options={[{ value: '', label: 'Todos os Fornecedores' }, ...fornList.map(f => ({ value: f.id, label: f.nome }))]}
                placeholder="Selecione um fornecedor..."
              />
              <p className="text-xs text-muted-foreground">Deixe em branco para considerar todos os fornecedores</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Valor Orçado</Label>
              <MoneyInput
                value={form.valor_orcado}
                onValueChange={(v) => setForm({ ...form, valor_orcado: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
              {saving ? 'Salvando...' : editing ? 'Atualizar' : 'Criar Controle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <FornecedorQuickDialog
        open={fornDialogOpen}
        onClose={() => setFornDialogOpen(false)}
        onSaved={(novo) => {
          if (novo) setFornList(prev => [...prev, novo]);
          setFornDialogOpen(false);
        }}
      />
    </>
  );
}