import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, FileText, Calendar, Truck, Receipt, AlertTriangle, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { parseNFeXML } from '@/lib/nfeParser';

export default function NotaXmlDialog({ open, onOpenChange, lancamento, fornecedorNome, empNome }) {
  const [loading, setLoading] = useState(false);
  const [nota, setNota] = useState(null);
  const [error, setError] = useState(null);
  const [signedUrl, setSignedUrl] = useState(null);

  useEffect(() => {
    if (!open || !lancamento?.xml_file_uri) {
      setNota(null);
      setError(null);
      setSignedUrl(null);
      return;
    }
    setLoading(true);
    setError(null);
    setNota(null);

    (async () => {
      try {
        const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: lancamento.xml_file_uri });
        const url = res?.signed_url;
        if (!url) throw new Error('Não foi possível obter o arquivo');
        setSignedUrl(url);

        const resp = await fetch(url);
        if (!resp.ok) throw new Error('Erro ao baixar XML');
        const xmlText = await resp.text();
        const parsed = parseNFeXML(xmlText);
        setNota(parsed);
      } catch (e) {
        setError(e.message || 'Erro ao carregar nota fiscal');
      } finally {
        setLoading(false);
      }
    })();
  }, [open, lancamento]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#E07B39]" />
            {lancamento?.numero_nota || 'Nota Fiscal'}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[#E07B39]" />
          </div>
        )}

        {error && (
          <div className="text-center py-8 space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
            <p className="text-sm text-slate-600">{error}</p>
          </div>
        )}

        {!loading && !error && nota && (
          <div className="space-y-4">
            {/* Cabeçalho */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 rounded-lg p-3">
              <div>
                <p className="text-xs text-slate-400">Fornecedor</p>
                <p className="text-sm font-medium text-slate-700">{nota.fornecedor.nome || fornecedorNome || '—'}</p>
                <p className="text-xs text-slate-500">CNPJ: {nota.fornecedor.cnpjFormatado || 'N/D'}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Projeto</p>
                <p className="text-sm font-medium text-slate-700">{empNome || '—'}</p>
                <p className="text-xs text-slate-500 flex items-center justify-end gap-1 mt-0.5">
                  <Calendar className="w-3 h-3" /> {formatDate(nota.dataEmissao)}
                </p>
              </div>
            </div>

            {/* Valores */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Valor Total da Nota</p>
                <p className="text-lg font-bold text-[#1B3A5C]">{formatCurrency(nota.valorTotal)}</p>
              </div>
              <div className={`rounded-lg p-3 ${nota.valorCreditoICMS > 0 ? 'bg-green-50' : 'bg-amber-50'}`}>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  {nota.valorCreditoICMS > 0 ? <Receipt className="w-3 h-3 text-green-600" /> : <AlertTriangle className="w-3 h-3 text-amber-500" />}
                  Crédito Tributário ICMS
                </p>
                <p className={`text-lg font-bold ${nota.valorCreditoICMS > 0 ? 'text-green-600' : 'text-amber-600'}`}>
                  {nota.valorCreditoICMS > 0 ? formatCurrency(nota.valorCreditoICMS) : 'Sem crédito'}
                </p>
              </div>
            </div>

            {/* Itens */}
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">Itens da Nota ({nota.itens.length})</p>
              <div className="border rounded-md overflow-hidden max-h-[300px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Descrição</th>
                      <th className="text-right px-3 py-2 font-medium">Qtd</th>
                      <th className="text-right px-3 py-2 font-medium">Vl. Unit.</th>
                      <th className="text-right px-3 py-2 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {nota.itens.map((item, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}>
                        <td className="px-3 py-2">
                          <span className="text-slate-400 mr-1">{item.codigo}</span>
                          {item.descricao}
                        </td>
                        <td className="text-right px-3 py-2 tabular-nums">{item.quantidade} {item.unidade}</td>
                        <td className="text-right px-3 py-2 tabular-nums">{formatCurrency(item.valorUnitario)}</td>
                        <td className="text-right px-3 py-2 tabular-nums font-medium">{formatCurrency(item.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Download */}
            {signedUrl && (
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(signedUrl, '_blank')}
                  className="border-[#1B3A5C] text-[#1B3A5C] hover:bg-[#1B3A5C] hover:text-white"
                >
                  <Download className="w-4 h-4 mr-1" /> Baixar XML
                </Button>
              </div>
            )}
          </div>
        )}

        {!loading && !error && !nota && !lancamento?.xml_file_uri && (
          <div className="text-center py-8 space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500">Esta nota não possui arquivo XML salvo.</p>
            <p className="text-xs text-slate-400">Notas importadas antes da implementação do salvamento de XML não têm arquivo disponível.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}