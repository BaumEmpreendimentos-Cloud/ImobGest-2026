import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { printReport, buildPrintFileName } from '@/lib/printReport';
import PrintOptionsDialog from '@/components/PrintOptionsDialog';

export default function PrintButton({ contentRef, title, subtitle, fileName, className, variant, size }) {
  const [open, setOpen] = useState(false);
  const fileBase = fileName || title;
  const pdfFileName = buildPrintFileName(fileBase);

  const handlePrint = () => {
    setOpen(false);
    printReport({ title, subtitle, contentRef, fileName: pdfFileName });
  };

  return (
    <>
      <Button
        variant={variant || 'outline'}
        size={size || 'sm'}
        className={className}
        onClick={() => setOpen(true)}
      >
        <Printer className="w-4 h-4 mr-1" /> Imprimir
      </Button>

      <PrintOptionsDialog
        open={open}
        onOpenChange={setOpen}
        fileName={pdfFileName}
        onSavePdf={handlePrint}
        onPrint={handlePrint}
      />
    </>
  );
}