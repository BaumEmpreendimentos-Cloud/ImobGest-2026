import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { GitMerge, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';
import SearchableSelect from '@/components/orcamento/SearchableSelect';

export default function MergeFornecedoresDialog({ open, onOpenChange, fornecedores, onMerged }) {
  const [manterId, setManterId] = useState('');
  const [removerId, setRemoverId] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const manter = useMemo(() => fornecedores.find(f => f.id === manterId), [fornecedores, manterId]);
  const remover = useMemo(() => fornecedores.find(f => f.id === removerId), [fornecedores, removerId]);

  const reset = () => { setManterId(''); setRemoverId(''); setStep(1); setLoading(false); };

  const handleClose = (v) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const handleMerge = async () => {
    if (!manterId || !removerId || manterId === removerId) return;
    setLoading(true);
    try {
      // 1. Transferir lançamentos financeiros
      await base44.entities.LancamentoFinanceiro.updateMany(
        { fornecedor_id: removerId },
        { $set: { fornecedor_id: manterId } }
      );
      // 2. Transferir itens de nota
      await base44.entities.ItemNota.updateMany(
        { fornecedor_id: removerId },
        { $set: { fornecedor_id: manterId, fornecedor_nome: manter?.nome } }
      );
      // 3. Transferir materiais (último fornecedor)
      await base44.entities.Material.updateMany(
        { ultimo_fornecedor_id: removerId },
        { $set: { ultimo_fornecedor_id: manterId, ultimo_fornecedor_nome: manter?.nome } }
      );
      // 4. Transferir histórico de preços
      await base44.entities.HistoricoPrecoMaterial.updateMany(
        { fornecedor_id: removerId },
        { $set: { fornecedor_id: manterId, fornecedor_nome: manter?.nome } }
      );
      // 5. Excluir o fornecedor duplicado
      await base44.entities.Fornecedor.delete(removerId);

      onMerged?.();
      handleClose(false);
    } catch (e) {
      console.error('Erro ao mesclar fornecedores:', e);
      alert('Erro ao mesclar fornecedores: ' + (e.message || 'desconhecido'));
    }
    setLoading(false);
  };

  const canProceed = manterId && removerId && manterId !== removerId;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-[#E07B39]" />
            Mesclar Fornecedores
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-slate-500">
              Selecione dois fornecedores para mesclar. Os lançamentos do fornecedor removido serão transferidos para o fornecedor que permanece.
            </p>
            <div>
              <Label className="mb-1.5">Fornecedor que permanece (manter)</Label>
              <SearchableSelect
                value={manterId}
                onValueChange={setManterId}
                options={fornecedores.map(f => ({ value: f.id, label: f.nome }))}
                placeholder="Selecionar fornecedor..."
                className="w-full"
              />
            </div>
            <div className="flex justify-center">
              <ArrowRight className="w-4 h-4 text-slate-300 rotate-90" />
            </div>
            <div>
              <Label className="mb-1.5">Fornecedor que será excluído (remover)</Label>
              <SearchableSelect
                value={removerId}
                onValueChange={setRemoverId}
                options={fornecedores.filter(f => f.id !== manterId).map(f => ({ value: f.id, label: f.nome }))}
                placeholder="Selecionar fornecedor..."
                className="w-full"
              />
            </div>
            {canProceed && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-xs text-blue-700 space-y-1">
                <p><strong>{remover?.nome}</strong> será excluído.</p>
                <p>Todos os lançamentos vinculados serão transferidos para <strong>{manter?.nome}</strong>.</p>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 py-2">
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm text-amber-700 flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Confirme a mesclagem</p>
                <p className="text-xs mt-1">O fornecedor <strong>{remover?.nome}</strong> será excluído e todos os seus lançamentos transferidos para <strong>{manter?.nome}</strong>. Esta ação não pode ser desfeita.</p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 1 && (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
              <Button
                onClick={() => setStep(2)}
                disabled={!canProceed}
                className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
              >
                Continuar
              </Button>
            </>
          )}
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>
              <Button
                onClick={handleMerge}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Confirmar e Mesclar
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}