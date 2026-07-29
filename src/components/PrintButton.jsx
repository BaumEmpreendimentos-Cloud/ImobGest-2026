import React from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { printReport } from '@/lib/printReport';

export default function PrintButton({ contentRef, title, subtitle, className, variant, size }) {
  return (
    <Button
      variant={variant || 'outline'}
      size={size || 'sm'}
      className={className}
      onClick={() => printReport({ title, subtitle, contentRef })}
    >
      <Printer className="w-4 h-4 mr-1" /> Imprimir
    </Button>
  );
}