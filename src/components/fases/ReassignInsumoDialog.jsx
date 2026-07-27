import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle } from 'lucide-react';

export default function ReassignInsumoDialog({ open, insumoNome, lancamentosCount, insumos, onConfirm, onCancel }) {
  const [newId, setNewId] = useState('');

  useEffect(() => { if (open) setNewId(''); }, [open]);

  const selected = insumos.find((i) => i.id === newId);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Revincular lançamentos</DialogTitle></DialogHeader>
        <div className="flex items-start gap-3 py-2">
          <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
          <p className="text-sm text-slate-600">
            O insumo <b>{insumoNome}</b> possui <b>{lancamentosCount}</b> lançamento(s) vinculado(s). Escolha um novo insumo para recebê-los antes de excluir.
          </p>
        </div>
        <div className="py-2">
          <Label>Novo insumo *</Label>
          <Select value={newId} onValueChange={setNewId}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Selecione o novo insumo" /></SelectTrigger>
            <SelectContent>
              {insumos.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.fase_obra_nome ? `${i.fase_obra_nome} › ${i.nome}` : i.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {insumos.length === 0 && (
            <p className="text-xs text-red-500 mt-2">Não há outros insumos disponíveis. Crie um novo insumo antes de excluir este.</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button
            disabled={!newId || insumos.length === 0}
            onClick={() => onConfirm(selected)}
            className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
          >
            Revincular e excluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}