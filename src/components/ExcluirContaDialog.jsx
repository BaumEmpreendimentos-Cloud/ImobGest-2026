import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Trash2, Loader2 } from 'lucide-react';

export default function ExcluirContaDialog({ open, onOpenChange }) {
  const { logout } = useAuth();
  const [step, setStep] = useState(1);
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setStep(1); setConfirmText(''); setError(''); setLoading(false); };

  const handleClose = (v) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const finalizar = async () => {
    setLoading(true);
    setError('');
    try {
      await base44.functions.invoke('excluir-conta', {});
      await logout('/login');
    } catch (e) {
      setError(e?.message || 'Erro ao excluir conta.');
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" /> Excluir Conta
          </DialogTitle>
        </DialogHeader>

        {step === 1 ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-slate-600">
              A exclusão da conta é <strong>permanente e irreversível</strong>. Todos os dados de acesso do seu usuário serão removidos do sistema.
            </p>
            <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700 space-y-1">
              <p className="font-semibold">Atenção:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Você perderá imediatamente o acesso ao sistema.</li>
                <li>Os dados vinculados ao seu usuário serão apagados.</li>
                <li>Esta ação não pode ser desfeita.</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <p className="text-sm text-slate-600">
              Para confirmar a exclusão definitiva, digite <strong>EXCLUIR</strong> no campo abaixo.
            </p>
            <div>
              <Label>Confirmação</Label>
              <Input value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="EXCLUIR" autoFocus />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)} disabled={loading}>Cancelar</Button>
          {step === 1 ? (
            <Button variant="destructive" className="bg-red-600 hover:bg-red-700" onClick={() => setStep(2)}>
              <Trash2 className="w-4 h-4 mr-1" /> Continuar
            </Button>
          ) : (
            <Button
              variant="destructive"
              className="bg-red-600 hover:bg-red-700"
              disabled={loading || confirmText !== 'EXCLUIR'}
              onClick={finalizar}
            >
              {loading ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Excluindo...</> : <><Trash2 className="w-4 h-4 mr-1" /> Excluir Definitivamente</>}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}