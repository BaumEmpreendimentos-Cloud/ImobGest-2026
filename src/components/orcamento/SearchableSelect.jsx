import React, { useState, useRef } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SearchableSelect({ value, onValueChange, options, placeholder, disabled, className, id, nextFocusId, skipTab }) {
  const [open, setOpen] = useState(false);
  const listRef = useRef(null);
  const selected = options.find(o => o.value === value);

  const handleSearchChange = () => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  };

  const focusNext = () => {
    if (!nextFocusId) return;
    setTimeout(() => {
      const el = document.getElementById(nextFocusId);
      if (el) {
        const focusable = el.matches('button, input, select, textarea, [tabindex]') ? el : el.querySelector('button, input, select, textarea');
        if (focusable) focusable.focus();
        else el.focus();
      }
    }, 50);
  };

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) handleSearchChange(); }}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" disabled={disabled}
          tabIndex={skipTab ? -1 : 0}
          onFocus={() => { if (!open) setOpen(true); }}
          className={cn("w-full justify-between font-normal h-9", !selected && "text-muted-foreground", className)}>
          <span className="truncate">{selected ? selected.label : (placeholder || 'Selecionar...')}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar..." onValueChange={handleSearchChange} />
          <CommandList ref={listRef}>
            <CommandEmpty>Nenhum resultado.</CommandEmpty>
            <CommandGroup>
              {options.map(o => (
                <CommandItem key={o.value} value={o.label}
                  onSelect={() => { onValueChange(o.value); setOpen(false); focusNext(); }}>
                  <Check className={cn("mr-2 h-4 w-4", value === o.value ? "opacity-100" : "opacity-0")} />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}