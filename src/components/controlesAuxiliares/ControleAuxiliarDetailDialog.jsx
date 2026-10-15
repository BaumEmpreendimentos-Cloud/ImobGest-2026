import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatCurrency, formatDate, statusLabels } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';
import { Trash2, Pencil, AlertTriangle } from 'lucide-react';
import PrintButton from '@/components/PrintButton';

export default function ControleAuxiliarDetailDialog({ open, onClose, controle, onEdit, onDeleted }) {
  const { toast } = useToast();
  const [lancamentos, setLancamentos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleteConf, setDeleteConf] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    if (!open || !controle) return;
    const load = async () => {
      setLoading(true);
      try {
        const filters = {
          empreendimento_id: controle.empreendimento_id,
          detalhamento_id: controle.detalhamento_id,
          tipo: 'despesa',
        };
        if (controle.fornecedor_id) {
          filters.fornecedor_id = controle.fornecedor_id;
        }
        const lans = await base44.entities.LancamentoFinanceiro.filter(filters, '-data_vencimento', 500);
        setLancamentos(lans || []);
      } catch (err) {
        toast({ title: 'Erro ao carregar lançamentos', description: err.message, variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [open, controle]);

  const totalPago = lancamentos.filter(l => l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);
  const totalPendente = lancamentos.filter(l => l.status === 'pendente').reduce((s, l) => s + (l.valor || 0), 0);
  const totalGeral = totalPago + totalPendente;
  const saldo = (controle?.valor_orcado || 0) - totalGeral;

  const handleDelete = async () => {
    try {
      await base44.entities.ControleAuxiliar.delete(controle.id);
      toast({ title: 'Controle excluído' });
      setDeleteConf(false);
      onDeleted?.();
      onClose();
    } catch (err) {
      toast({ title: 'Erro ao excluir', description: err.message, variant: 'destructive' });
    }
  };

  if (!controle) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">{controle.nome}</DialogTitle>
          </DialogHeader>

          <div ref={printRef}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-2">
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Orçado</p>
              <p className="text-base font-bold text-slate-800">{formatCurrency(controle.valor_orcado || 0)}</p>
            </div>
            <div className="bg-green-50 rounded-lg border border-green-200 p-3">
              <p className="text-xs text-green-600">Pago</p>
              <p className="text-base font-bold text-green-700">{formatCurrency(totalPago)}</p>
            </div>
            <div className="bg-amber-50 rounded-lg border border-amber-200 p-3">
              <p className="text-xs text-amber-600">Pendente</p>
              <p className="text-base font-bold text-amber-700">{formatCurrency(totalPendente)}</p>
            </div>
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Saldo</p>
              <p className={`text-base font-bold ${saldo >= 0 ? 'text-blue-700' : 'text-red-600'}`}>{formatCurrency(saldo)}</p>
            </div>
          </div>

          <div className="text-sm space-y-1 py-2 border-y">
            <div className="flex gap-2"><span className="font-semibold text-slate-600">Insumo:</span> <span>{controle.detalhamento_nome || '-'}</span></div>
            <div className="flex gap-2"><span className="font-semibold text-slate-600">Fornecedor:</span> <span>{controle.fornecedor_nome || 'Todos'}</span></div>
          </div>

          <div className="py-2">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Lançamentos Vinculados ({lancamentos.length})</h3>
            {loading ? (
              <div className="flex justify-center py-8"><div className="w-6 h-6 border-3 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>
            ) : lancamentos.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">Nenhum lançamento vinculado encontrado</div>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Descrição</th>
                      <th className="text-left px-3 py-2 font-semibold hidden md:table-cell">Vencimento</th>
                      <th className="text-right px-3 py-2 font-semibold">Valor</th>
                      <th className="text-center px-3 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lancamentos.map(l => (
                      <tr key={l.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2">{l.descricao || '-'}</td>
                        <td className="px-3 py-2 hidden md:table-cell text-slate-600">{l.data_vencimento ? formatDate(l.data_vencimento) : '-'}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(l.valor || 0)}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`px-2 py-0.5 rounded text-xs ${l.status === 'pago' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                            {statusLabels[l.status] || l.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          </div>

          <DialogFooter className="flex justify-between">
            <Button variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" onClick={() => setDeleteConf(true)}>
              <Trash2 className="w-4 h-4 mr-1" /> Excluir
            </Button>
            <div className="flex gap-2">
              <PrintButton
                contentRef={printRef}
                title={controle.nome}
                subtitle={`Insumo: ${controle.detalhamento_nome || '-'} · Fornecedor: ${controle.fornecedor_nome || 'Todos'}`}
              />
              <Button variant="outline" onClick={onClose}>Fechar</Button>
              <Button onClick={() => { onEdit?.(controle); onClose(); }} className="bg-[#1B3A5C] hover:bg-[#152e47] text-white">
                <Pencil className="w-4 h-4 mr-1" /> Editar
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteConf} onOpenChange={setDeleteConf}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /> Confirmar Exclusão</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 py-2">Deseja realmente excluir o controle "{controle.nome}"? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConf(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}