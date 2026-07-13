import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function UnidadeCard({ index, unidade, onChange, onRemove }) {
  const upd = (field, value) => {
    const next = { ...unidade, [field]: value };
    if (field === 'metragem_privativa' || field === 'area_comum') {
      next.metragem_total = (Number(next.metragem_privativa) || 0) + (Number(next.area_comum) || 0);
    }
    onChange(next);
  };

  // 'andar' is stored in the unidade object and passed up via onChange

  return (
    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-slate-700">Unidade {index + 1}</h4>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onRemove}>
          <Trash2 className="w-3.5 h-3.5 text-red-400" />
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div>
          <Label className="text-xs">Identificação *</Label>
          <Input value={unidade.identificacao} onChange={e => upd('identificacao', e.target.value)} placeholder="Ex: 101, A-01" />
        </div>
        <div>
          <Label className="text-xs">Andar</Label>
          <Input value={unidade.andar} onChange={e => upd('andar', e.target.value)} placeholder="Ex: 1º" />
        </div>
        <div>
          <Label className="text-xs">Metragem Privativa (m²)</Label>
          <Input type="number" value={unidade.metragem_privativa} onChange={e => upd('metragem_privativa', e.target.value)} />
        </div>
        <div>
          <Label className="text-xs">Garagem</Label>
          <Input value={unidade.garagem} onChange={e => upd('garagem', e.target.value)} placeholder="Ex: 1 vaga" />
        </div>
        <div>
          <Label className="text-xs">Área Comum (m²)</Label>
          <Input type="number" value={unidade.area_comum} onChange={e => upd('area_comum', e.target.value)} />
        </div>
        <div>
          <Label className="text-xs">Metragem Total (m²)</Label>
          <Input type="number" value={unidade.metragem_total} onChange={e => upd('metragem_total', e.target.value)} />
        </div>
        <div>
          <Label className="text-xs">Posição</Label>
          <Select value={unidade.posicao} onValueChange={v => upd('posicao', v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="frente">Frente</SelectItem>
              <SelectItem value="fundos">Fundos</SelectItem>
              <SelectItem value="lateral">Lateral</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}