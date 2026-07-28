import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Search } from 'lucide-react';

export default function ReassignInsumoDialog({ open, insumoNome, lancamentosCount, insumos, onConfirm, onCancel }) {
  const [newId, setNewId] = useState('');
  const [busca, setBusca] = useState('');

  useEffect(() => { if (open) { setNewId(''); setBusca(''); } }, [open]);

  const selected = insumos.find((i) => i.id === newId);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return insumos;
    return insumos.filter((i) => {
      const nome = (i.nome || '').toLowerCase();
      const fase = (i.fase_obra_nome || '').toLowerCase();
      return nome.includes(q) || fase.includes(q);
    });
  }, [insumos, busca]);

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
        <div className="py-2 space-y-2">
          <Label>Novo insumo *</Label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar insumo..." className="pl-8" autoFocus />
          </div>
          <div className="border border-slate-200 rounded-md max-h-56 overflow-y-auto divide-y divide-slate-100">
            {filtrados.map((i) => (
              <button
                type="button"
                key={i.id}
                onClick={() => setNewId(i.id)}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${newId === i.id ? 'bg-blue-50 text-[#1B3A5C] font-medium' : 'hover:bg-slate-50 text-slate-700'}`}
              >
                {i.fase_obra_nome ? `${i.fase_obra_nome} › ${i.nome}` : i.nome}
              </button>
            ))}
            {filtrados.length === 0 && (
              <p className="px-3 py-4 text-xs text-slate-400 text-center">Nenhum insumo encontrado.</p>
            )}
          </div>
          {insumos.length === 0 && (
            <p className="text-xs text-red-500">Não há outros insumos disponíveis. Crie um novo insumo antes de excluir este.</p>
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