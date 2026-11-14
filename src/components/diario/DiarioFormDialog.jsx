import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import { formatDate } from '@/lib/format';

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const emptyForm = { comentario: '', empreendimento_id: '', fase_obra_id: '', detalhamento_id: '', fornecedor_id: '' };

export default function DiarioFormDialog({ open, onOpenChange, anotacao, empreendimentos, fornecedores, detalhamentos, fasesObra, empresaId, autorNome, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(anotacao
      ? {
        comentario: anotacao.comentario || '',
        empreendimento_id: anotacao.empreendimento_id || '',
        fase_obra_id: anotacao.fase_obra_id || '',
        detalhamento_id: anotacao.detalhamento_id || '',
        fornecedor_id: anotacao.fornecedor_id || '',
      }
      : emptyForm);
  }, [open, anotacao]);

  const dataFixa = anotacao?.data || hoje();
  // Insumos da etapa selecionada (mantém o insumo atual na lista)
  const insumosDisponiveis = form.fase_obra_id
    ? detalhamentos.filter(d => d.fase_obra_id === form.fase_obra_id || d.id === form.detalhamento_id)
    : detalhamentos;

  const handleSave = async () => {
    if (!empresaId) {
      alert('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar.');
      return;
    }
    const det = detalhamentos.find(d => d.id === form.detalhamento_id);
    const fase = fasesObra.find(f => f.id === form.fase_obra_id);
    const empreendimento = empreendimentos.find(e => e.id === form.empreendimento_id);
    const fornecedor = fornecedores.find(f => f.id === form.fornecedor_id);
    const atualizacao = {
      comentario: form.comentario || '',
      empreendimento_id: form.empreendimento_id || '',
      empreendimento_nome: empreendimento?.nome || '',
      detalhamento_id: det?.id || '',
      detalhamento_nome: det?.nome || '',
      fase_obra_id: fase?.id || '',
      fase_obra_nome: fase ? `${fase.codigo} - ${fase.nome}` : '',
      fornecedor_id: fornecedor?.id || '',
      fornecedor_nome: fornecedor?.nome || '',
    };
    setSaving(true);
    try {
      if (anotacao) {
        await base44.entities.DiarioObra.update(anotacao.id, atualizacao);
      } else {
        await base44.entities.DiarioObra.create({
          ...atualizacao,
          empresa_id: empresaId,
          data: hoje(),
          autor_nome: autorNome || '',
        });
      }
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar anotação: ' + (e.message || 'tente novamente.'));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{anotacao ? 'Editar Anotação' : 'Nova Anotação'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div>
            <Label>Data</Label>
            <Input value={formatDate(dataFixa)} disabled className="bg-slate-50" />
          </div>
          <div>
            <Label>Projeto</Label>
            <SearchableSelect
              value={form.empreendimento_id || 'none'}
              onValueChange={v => setForm(f => ({ ...f, empreendimento_id: v === 'none' ? '' : v }))}
              options={[{ value: 'none', label: '—' }, ...empreendimentos.map(e => ({ value: e.id, label: e.nome }))]}
              placeholder="Selecionar..."
              skipTab
            />
          </div>
          <div>
            <Label>Etapa da Obra</Label>
            <SearchableSelect
              value={form.fase_obra_id || 'none'}
              onValueChange={v => setForm(f => ({ ...f, fase_obra_id: v === 'none' ? '' : v }))}
              options={[{ value: 'none', label: '—' }, ...fasesObra.map(fa => ({ value: fa.id, label: `${fa.codigo} - ${fa.nome}` }))]}
              placeholder="Selecionar..."
              skipTab
            />
          </div>
          <div>
            <Label>Insumo</Label>
            <SearchableSelect
              value={form.detalhamento_id || 'none'}
              onValueChange={v => {
                const detId = v === 'none' ? '' : v;
                const det = detalhamentos.find(d => d.id === detId);
                setForm(f => ({ ...f, detalhamento_id: detId, fase_obra_id: det?.fase_obra_id || f.fase_obra_id }));
              }}
              options={[{ value: 'none', label: '—' }, ...insumosDisponiveis.map(d => ({ value: d.id, label: d.nome }))]}
              placeholder="Selecionar..."
              skipTab
            />
          </div>
          <div className="col-span-2">
            <Label>Fornecedor</Label>
            <SearchableSelect
              value={form.fornecedor_id || 'none'}
              onValueChange={v => setForm(f => ({ ...f, fornecedor_id: v === 'none' ? '' : v }))}
              options={[{ value: 'none', label: '—' }, ...fornecedores.map(f => ({ value: f.id, label: f.nome }))]}
              placeholder="Selecionar..."
              skipTab
            />
          </div>
          <div className="col-span-2">
            <Label>Comentário</Label>
            <Textarea rows={6} value={form.comentario} onChange={e => setForm(f => ({ ...f, comentario: e.target.value }))} placeholder="Descreva a anotação do dia..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}