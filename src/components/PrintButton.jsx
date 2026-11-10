import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { printReport, exportReportPdf, buildPrintFileName } from '@/lib/printReport';
import PrintOptionsDialog from '@/components/PrintOptionsDialog';

export default function PrintButton({ contentRef, title, subtitle, fileName, className, variant, size }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const fileBase = fileName || title;
  const pdfFileName = buildPrintFileName(fileBase);

  const handlePrint = () => {
    setOpen(false);
    printReport({ title, subtitle, contentRef, fileName: pdfFileName });
  };

  const handleSavePdf = async () => {
    setBusy(true);
    try {
      await exportReportPdf({ title, subtitle, contentRef, fileName: pdfFileName });
      setOpen(false);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível gerar o PDF',
        description: 'Tente novamente ou use a opção "Imprimir diretamente".',
      });
    } finally {
      setBusy(false);
    }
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
        busy={busy}
        onSavePdf={handleSavePdf}
        onPrint={handlePrint}
      />
    </>
  );
}