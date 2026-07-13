import React from 'react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MoneyInput from '@/components/ui/money-input';
import { Trash2 } from 'lucide-react';

export default function ReforcosSection({ reforcos, onChange }) {
  const handleNumChange = (n) => {
    const num = Math.max(0, Math.min(50, Number(n) || 0));
    const arr = Array.from({ length: num }, (_, i) => reforcos[i] || { valor: 0, data_pagamento: '' });
    onChange(arr);
  };

  const updateItem = (idx, field, value) => {
    onChange(reforcos.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const removeItem = (idx) => {
    onChange(reforcos.filter((_, i) => i !== idx));
  };

  return (
    <div className="col-span-2 border border-slate-200 rounded-lg p-4 bg-slate-50/50">
      <div className="flex items-center justify-between mb-3">
        <Label className="text-sm font-semibold">Reforços</Label>
        <div className="flex items-center gap-2">
          <Label className="text-xs text-slate-500">Nº de reforços</Label>
          <Input type="number" min="0" max="50" value={reforcos.length} onChange={e => handleNumChange(e.target.value)} className="w-20 h-8" />
        </div>
      </div>
      {reforcos.length > 0 && (
        <div className="space-y-2">
          {reforcos.map((r, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-1 text-xs text-slate-400 pt-1">#{i + 1}</div>
              <div className="col-span-5">
                <MoneyInput value={r.valor} onChange={v => updateItem(i, 'valor', v)} placeholder="0,00" className="h-8" />
              </div>
              <div className="col-span-5">
                <Input type="date" value={r.data_pagamento} onChange={e => updateItem(i, 'data_pagamento', e.target.value)} className="h-8" />
              </div>
              <div className="col-span-1">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeItem(i)}>
                  <Trash2 className="w-3 h-3 text-red-400" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}