import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ImportarNotas from '@/pages/ImportarNotas';

export default function ImportarNotasDialog({ open, onClose, onImported }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0">
        <DialogHeader className="p-4 border-b sticky top-0 bg-white z-10 mb-0">
          <DialogTitle>Importar Notas Fiscais (XML)</DialogTitle>
        </DialogHeader>
        <div className="p-4 md:p-6">
          <ImportarNotas embedded onClose={onClose} onImported={onImported} />
        </div>
      </DialogContent>
    </Dialog>
  );
}