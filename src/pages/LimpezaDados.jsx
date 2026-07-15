import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Trash2, AlertTriangle, RefreshCw } from 'lucide-react';

const ENTIDADES = [
  { name: 'Empreendimento', label: 'Empreendimentos' },
  { name: 'Bloco', label: 'Blocos / Torres' },
  { name: 'Unidade', label: 'Unidades' },
  { name: 'Comprador', label: 'Compradores' },
  { name: 'Fornecedor', label: 'Fornecedores' },
  { name: 'Contrato', label: 'Contratos' },
  { name: 'Proposta', label: 'Propostas' },
  { name: 'Parcela', label: 'Parcelas' },
  { name: 'LancamentoFinanceiro', label: 'Lançamentos Financeiros' },
  { name: 'ContratoFornecedor', label: 'Contratos de Fornecedor' },
  { name: 'MedicaoObra', label: 'Medições de Obra' },
  { name: 'ItemNota', label: 'Itens de Nota' },
  { name: 'Evento', label: 'Eventos da Agenda' },
  { name: 'CronogramaObra', label: 'Cronograma de Obra' },
];

export default function LimpezaDados() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [empresas, setEmpresas] = useState([]);
  const [empresaSel, setEmpresaSel] = useState('todas');
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const emps = await base44.entities.Empresa.list();
        setEmpresas(emps);
      }
      const c = {};
      for (const e of ENTIDADES) {
        try {
          const filter = empresaSel === 'todas' ? {} : { empresa_id: empresaSel };
          const recs = await base44.entities[e.name].filter(filter);
          c[e.name] = recs.length;
        } catch {
          c[e.name] = 0;
        }
      }
      setCounts(c);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [empresaSel]);

  const totalRegistros = Object.values(counts).reduce((a, b) => a + (b || 0), 0);

  const openConfirm = (t) => {
    setTarget(t);
    setConfirmText('');
    setConfirmOpen(true);
  };

  const targetLabel = () => {
    if (target === 'TODAS') return 'TODOS OS DADOS';
    return ENTIDADES.find((e) => e.name === target)?.label || target;
  };

  const doDelete = async () => {
    if (confirmText !== 'EXCLUIR') return;
    setDeleting(true);
    const filter = empresaSel === 'todas' ? {} : { empresa_id: empresaSel };
    const targets = target === 'TODAS' ? ENTIDADES.map((e) => e.name) : [target];
    for (const name of targets) {
      try {
        await base44.entities[name].deleteMany(filter);
      } catch (err) {
        console.error(name, err);
      }
    }
    setDeleting(false);
    setConfirmOpen(false);
    load();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
          <Trash2 className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Limpeza de Dados</h1>
          <p className="text-sm text-slate-500">Remoção de dados de teste. Operação irreversível.</p>
        </div>
      </div>

      {isAdmin && (
        <div className="flex items-end gap-3 mb-4">
          <div className="w-72">
            <Label>Escopo da empresa</Label>
            <Select value={empresaSel} onValueChange={setEmpresaSel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as empresas</SelectItem>
                {empresas.map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-slate-600">
          Total de registros: <span className="font-semibold">{totalRegistros}</span>
        </div>
        <Button variant="destructive" onClick={() => openConfirm('TODAS')} disabled={loading || totalRegistros === 0}>
          <Trash2 className="w-4 h-4" /> Excluir Tudo
        </Button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Entidade</th>
              <th className="px-4 py-3 font-medium text-right">Registros</th>
              <th className="px-4 py-3 font-medium text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ENTIDADES.map((e) => (
              <tr key={e.name} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-800">{e.label}</td>
                <td className="px-4 py-3 text-right text-slate-600">{counts[e.name] ?? '-'}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => openConfirm(e.name)}
                    disabled={loading || !counts[e.name]}
                  >
                    <Trash2 className="w-4 h-4" /> Excluir
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" /> Confirmar exclusão
            </DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-3">
            <p className="text-sm text-slate-600">
              Você está prestes a excluir <strong>{targetLabel()}</strong>
              {empresaSel === 'todas' && isAdmin ? ' de TODAS as empresas' : ''}.
              Esta ação <strong>não pode ser desfeita</strong>.
            </p>
            <div>
              <Label>Digite <strong>EXCLUIR</strong> para confirmar</Label>
              <Input value={confirmText} onChange={(ev) => setConfirmText(ev.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
            <Button
              variant="destructive"
              onClick={doDelete}
              disabled={deleting || confirmText !== 'EXCLUIR'}
            >
              {deleting ? 'Excluindo...' : 'Excluir Definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}