import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, FileText, Truck, Calendar } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';

export default function NotaDetalheDialog({ numeroNota, fornecedorNome, open, onOpenChange }) {
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !numeroNota) return;
    setLoading(true);
    base44.entities.ItemNota.filter({ numero_nota: numeroNota })
      .then(setItens)
      .catch(() => setItens([]))
      .finally(() => setLoading(false));
  }, [open, numeroNota]);

  const valorTotal = itens.reduce((s, i) => s + (i.valor_total || 0), 0);
  const manual = (numeroNota || '').startsWith('MAN-');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#E07B39]" />
            {manual ? 'Detalhamento do Lançamento' : 'Detalhamento da Nota Fiscal'}
          </DialogTitle>
        </DialogHeader>

        {/* Fornecedor */}
        {fornecedorNome && (
          <div className="flex items-center gap-2 bg-muted/50 rounded-md p-2.5">
            <Truck className="w-4 h-4 text-[#E07B39]" />
            <span className="text-sm font-medium">{fornecedorNome}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : itens.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Nenhum item detalhado encontrado para este lançamento.
          </p>
        ) : (
          <>
            <div className="border rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="text-left px-3 py-2">Item</th>
                    <th className="text-right px-3 py-2 w-20">Qtd</th>
                    <th className="text-right px-3 py-2 w-24">Vl. Unit.</th>
                    <th className="text-right px-3 py-2 w-28">Total</th>
                    <th className="text-left px-3 py-2 w-48">Etapa da Obra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {itens.map((item, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-3 py-2">
                        <span className="text-xs text-muted-foreground mr-1">{item.item_codigo}</span>
                        {item.item_descricao}
                      </td>
                      <td className="text-right px-3 py-2 tabular-nums">{item.quantidade} {item.unidade}</td>
                      <td className="text-right px-3 py-2 tabular-nums">{formatCurrency(item.valor_unitario)}</td>
                      <td className="text-right px-3 py-2 tabular-nums font-medium">{formatCurrency(item.valor_total)}</td>
                      <td className="px-3 py-2">
                        {item.fase_obra_nome ? (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                            {item.fase_obra_nome}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted/50 font-semibold">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-right">{manual ? 'Total do Lançamento' : 'Total da Nota'}</td>
                    <td className="px-3 py-2 text-right text-[#1B3A5C]">{formatCurrency(valorTotal)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}