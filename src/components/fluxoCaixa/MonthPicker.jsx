import React, { useState, useEffect } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { monthLabel } from '@/lib/fluxoCaixa';

const MESES = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

export default function MonthPicker({ value, onChange, className }) {
  const [open, setOpen] = useState(false);
  const [draftYear, setDraftYear] = useState(null);
  const [draftMonth, setDraftMonth] = useState(null); // 1-12

  const [curYear, curMonth] = value
    ? value.split('-').map(Number)
    : [new Date().getFullYear(), new Date().getMonth() + 1];

  useEffect(() => {
    if (open) {
      setDraftYear(curYear);
      setDraftMonth(curMonth);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const aplicar = () => {
    if (draftYear && draftMonth) {
      const mm = String(draftMonth).padStart(2, '0');
      onChange(`${draftYear}-${mm}`);
    }
    setOpen(false);
  };

  const isDraft = draftYear && draftMonth;
  const draftKey = isDraft ? `${draftYear}-${String(draftMonth).padStart(2, '0')}` : value;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm text-left hover:bg-accent/40',
            className
          )}
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-slate-400" />
            <span className={value ? 'text-foreground' : 'text-muted-foreground'}>
              {value ? monthLabel(value) : 'Selecionar mês'}
            </span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => setDraftYear((y) => y - 1)}
            className="p-1 rounded hover:bg-accent no-select"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-semibold text-sm text-slate-700 min-w-[3rem] text-center">
            {draftYear ?? curYear}
          </span>
          <button
            type="button"
            onClick={() => setDraftYear((y) => y + 1)}
            className="p-1 rounded hover:bg-accent no-select"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {MESES.map((m, i) => {
            const idx = i + 1;
            const selected = draftMonth === idx && draftYear === curYear;
            const isCurrent = curMonth === idx && curYear === curYear;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setDraftYear(draftYear ?? curYear);
                  setDraftMonth(idx);
                }}
                className={cn(
                  'py-2 text-xs rounded-md transition-colors no-select',
                  selected
                    ? 'bg-[#1B3A5C] text-white font-semibold'
                    : isCurrent
                    ? 'bg-[#E07B39]/10 text-[#E07B39] font-medium'
                    : 'text-slate-600 hover:bg-accent'
                )}
              >
                {m}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
          <span className="text-[11px] text-slate-400">
            {isDraft && draftKey !== value ? `Selecionado: ${monthLabel(draftKey)}` : 'Selecione e confirme'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={aplicar} className="bg-[#1B3A5C] hover:bg-[#152d47]">
              Aplicar
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}