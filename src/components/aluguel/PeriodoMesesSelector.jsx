import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function MonthField({ label, value, onChange, anos }) {
  const [open, setOpen] = useState(false);
  const [y, m] = value ? value.split('-') : ['', ''];
  const ano = y || String(new Date().getFullYear());
  const mes = m || String(new Date().getMonth() + 1).padStart(2, '0');
  const display = value ? `${MESES[Number(m) - 1]}/${y.slice(2)}` : '';

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-slate-700 font-medium">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 h-9 min-w-[112px] px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
            <span className={display ? '' : 'text-slate-400'}>{display || '—'}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3" align="start">
          <div className="flex gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wide">Mês</span>
              <Select value={mes} onValueChange={(v) => onChange(`${ano}-${v}`)}>
                <SelectTrigger className="w-24 h-8"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MESES.map((nome, i) => (
                    <SelectItem key={i} value={String(i + 1).padStart(2, '0')}>{nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wide">Ano</span>
              <Select value={ano} onValueChange={(v) => onChange(`${v}-${mes}`)}>
                <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {anos.map((a) => (
                    <SelectItem key={a} value={String(a)}>{a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default function PeriodoMesesSelector({ inicio, fim, onInicioChange, onFimChange, anosDisponiveis }) {
  const anos = React.useMemo(() => {
    const set = new Set((anosDisponiveis || []).map(Number));
    const atual = new Date().getFullYear();
    set.add(atual);
    set.add(atual - 1);
    return Array.from(set).sort((a, b) => b - a);
  }, [anosDisponiveis]);

  return (
    <div className="flex items-end gap-3">
      <MonthField label="Início" value={inicio} onChange={onInicioChange} anos={anos} />
      <MonthField label="Fim" value={fim} onChange={onFimChange} anos={anos} />
    </div>
  );
}