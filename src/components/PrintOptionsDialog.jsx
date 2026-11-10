import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileDown, Printer, Loader2 } from 'lucide-react';

export default function PrintOptionsDialog({ open, onOpenChange, fileName, busy, onSavePdf, onPrint }) {
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!busy) onOpenChange(v); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Imprimir relatório</DialogTitle>
        </DialogHeader>

        <div className="space-y-2 py-1">
          <button
            type="button"
            onClick={onSavePdf}
            disabled={busy}
            className="w-full flex items-center gap-3 border border-slate-200 rounded-lg px-4 py-3 text-left hover:border-[#E07B39] hover:bg-[#E07B39]/5 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy ? (
              <Loader2 className="w-5 h-5 text-[#E07B39] shrink-0 animate-spin" />
            ) : (
              <FileDown className="w-5 h-5 text-[#E07B39] shrink-0" />
            )}
            <div>
              <p className="text-sm font-medium text-slate-800">
                {busy ? 'Gerando PDF...' : 'Salvar em PDF'}
              </p>
              <p className="text-[11px] text-slate-500">
                {busy ? 'Aguarde, o download inicia sozinho' : 'Baixa o arquivo já com o nome correto'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onPrint}
            disabled={busy}
            className="w-full flex items-center gap-3 border border-slate-200 rounded-lg px-4 py-3 text-left hover:border-[#E07B39] hover:bg-[#E07B39]/5 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Printer className="w-5 h-5 text-[#1B3A5C] shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-800">Imprimir diretamente</p>
              <p className="text-[11px] text-slate-500">Enviar para a impressora</p>
            </div>
          </button>

          <p className="text-[11px] text-slate-400 pt-1 break-words">
            Nome do arquivo: <span className="text-slate-600 font-medium">{fileName}</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}