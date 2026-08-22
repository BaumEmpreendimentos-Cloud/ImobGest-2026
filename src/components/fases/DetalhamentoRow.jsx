import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Check, X, Pencil, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/orcamento/SearchableSelect';
import { titleCase } from '@/lib/format';

export default function DetalhamentoRow({ detalhamento, fases, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ nome: '', tipo: 'Despesa', ativo: true, fase_obra_id: '' });

  const startEdit = () => {
    setDraft({
      nome: detalhamento.nome,
      tipo: detalhamento.tipo || 'Despesa',
      ativo: detalhamento.ativo !== false,
      fase_obra_id: detalhamento.fase_obra_id || '',
    });
    setEditing(true);
  };

  const save = async () => {
    if (!draft.nome.trim()) return;
    const fase = (fases || []).find((f) => f.id === draft.fase_obra_id);
    await onSave(detalhamento.id, {
      nome: draft.nome.trim(),
      tipo: draft.tipo,
      ativo: draft.ativo,
      fase_obra_id: draft.fase_obra_id,
      fase_obra_nome: fase?.nome || '',
      fase_obra_codigo: fase?.codigo,
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <tr className="bg-orange-50">
        <td className="px-3 py-2">
          <Input
            value={draft.nome}
            onChange={(e) => setDraft((d) => ({ ...d, nome: e.target.value }))}
            autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
            className="h-8 text-sm"
          />
        </td>
        <td className="px-3 py-2">
          <SearchableSelect
            value={draft.fase_obra_id}
            onValueChange={(v) => setDraft((d) => ({ ...d, fase_obra_id: v }))}
            options={(fases || []).slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map((f) => ({ value: f.id, label: titleCase(f.nome) }))}
            placeholder="Etapa"
            className="h-8 text-sm"
          />
        </td>
        <td className="px-3 py-2">
          <Select value={draft.tipo} onValueChange={(v) => setDraft((d) => ({ ...d, tipo: v }))}>
            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Despesa">Despesa</SelectItem>
              <SelectItem value="Receita">Receita</SelectItem>
            </SelectContent>
          </Select>
        </td>
        <td className="px-3 py-2 text-center">
          <Checkbox checked={draft.ativo} onCheckedChange={(v) => setDraft((d) => ({ ...d, ativo: !!v }))} />
        </td>
        <td className="px-3 py-2 text-right">
          <div className="flex justify-end gap-1">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={save} title="Salvar"><Check className="w-3.5 h-3.5 text-green-600" /></Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditing(false)} title="Cancelar"><X className="w-3.5 h-3.5 text-slate-500" /></Button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-slate-50">
      <td className="px-3 py-2 text-sm text-slate-700">{titleCase(detalhamento.nome)}</td>
      <td className="px-3 py-2 text-sm text-slate-500">{detalhamento.fase_obra_nome ? titleCase(detalhamento.fase_obra_nome) : '—'}</td>
      <td className="px-3 py-2 text-sm text-slate-500">{detalhamento.tipo || 'Despesa'}</td>
      <td className="px-3 py-2 text-center">
        <span className={`text-xs px-2 py-0.5 rounded-full ${detalhamento.ativo !== false ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
          {detalhamento.ativo !== false ? 'Ativo' : 'Inativo'}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        <div className="flex justify-end gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={startEdit} title="Editar"><Pencil className="w-3.5 h-3.5 text-slate-500" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onDelete(detalhamento.id)} title="Excluir"><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
        </div>
      </td>
    </tr>
  );
}