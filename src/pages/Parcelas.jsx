import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Receipt, CheckCircle2, AlertCircle, DollarSign, CreditCard } from 'lucide-react';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';

export default function Parcelas() {
  const [items, setItems] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [indices, setIndices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterContrato, setFilterContrato] = useState('all');
  const [payDialog, setPayDialog] = useState(null);
  const [payForm, setPayForm] = useState({ valor_pago: '', data_pagamento: '', juros: 0, multa: 0 });
  const [payingId, setPayingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pars, conts, inds] = await Promise.all([
        base44.entities.Parcela.list('-created_date', 500),
        base44.entities.Contrato.list('-created_date', 200),
        base44.entities.IndiceMonetario.list('-created_date', 100),
      ]);
      setItems(pars);
      setContratos(conts);
      setIndices(inds);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const contratoLabel = (cid) => { const c = contratos.find(x => x.id === cid); return c ? c.numero_contrato : '—'; };

  const filtered = items.filter(p =>
    (filterStatus === 'all' || p.status === filterStatus) &&
    (filterContrato === 'all' || p.contrato_id === filterContrato)
  ).sort((a, b) => new Date(a.data_vencimento) - new Date(b.data_vencimento));

  const now = new Date();

  const openPay = (par) => {
    setPayForm({
      valor_pago: par.valor_atualizado || par.valor_original,
      data_pagamento: new Date().toISOString().split('T')[0],
      juros: 0,
      multa: 0
    });
    setPayDialog(par);
  };

  const handlePay = async () => {
    const payload = {
      status: 'paga',
      data_pagamento: payForm.data_pagamento,
      valor_pago: Number(payForm.valor_pago) || 0,
      juros: Number(payForm.juros) || 0,
      multa: Number(payForm.multa) || 0,
    };
    await base44.entities.Parcela.update(payDialog.id, payload);
    setPayDialog(null);
    loadData();
  };

  const handleOnlinePay = async (par) => {
    if (window.self !== window.top) {
      alert('O pagamento online funciona apenas com o app publicado. Publique o app e abra em uma nova aba para pagar.');
      return;
    }
    setPayingId(par.id);
    try {
      const res = await base44.functions.invoke('stripe-checkout', { parcela_id: par.id });
      if (res?.data?.url) {
        window.location.href = res.data.url;
      } else {
        alert('Não foi possível gerar o link de pagamento.');
      }
    } catch (e) {
      alert('Erro ao gerar pagamento: ' + (e?.message || 'erro'));
    } finally {
      setPayingId(null);
    }
  };

  const totalPendente = filtered.filter(p => p.status === 'pendente').reduce((s, p) => s + (p.valor_atualizado || p.valor_original), 0);
  const totalPago = filtered.filter(p => p.status === 'paga').reduce((s, p) => s + (p.valor_pago || 0), 0);
  const totalAtrasado = filtered.filter(p => p.status === 'pendente' && p.data_vencimento && new Date(p.data_vencimento) < now).reduce((s, p) => s + (p.valor_atualizado || p.valor_original), 0);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Parcelas</h1>
        <p className="text-slate-500 text-sm mt-1">Controle de parcelas e pagamentos</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><Receipt className="w-4 h-4 text-yellow-500" /><p className="text-xs text-slate-400">Pendente</p></div>
          <p className="text-lg font-bold text-slate-700">{formatCurrency(totalPendente)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><AlertCircle className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Atrasado</p></div>
          <p className="text-lg font-bold text-red-600">{formatCurrency(totalAtrasado)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><CheckCircle2 className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Recebido</p></div>
          <p className="text-lg font-bold text-green-600">{formatCurrency(totalPago)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={filterContrato} onValueChange={setFilterContrato}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Contrato" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Contratos</SelectItem>
            {contratos.map(c => <SelectItem key={c.id} value={c.id}>{c.numero_contrato}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Status</SelectItem>
            <SelectItem value="pendente">Pendente</SelectItem>
            <SelectItem value="paga">Paga</SelectItem>
            <SelectItem value="atrasada">Atrasada</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Parcela</th>
              <th className="text-left px-4 py-2">Contrato</th>
              <th className="text-right px-4 py-2">Valor Original</th>
              <th className="text-right px-4 py-2">Valor Atual.</th>
              <th className="text-left px-4 py-2">Vencimento</th>
              <th className="text-left px-4 py-2">Pagamento</th>
              <th className="text-center px-4 py-2">Status</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.slice(0, 200).map(p => {
              const overdue = p.status === 'pendente' && p.data_vencimento && new Date(p.data_vencimento) < now;
              return (
                <tr key={p.id} className={`hover:bg-slate-50 ${overdue ? 'bg-red-50/30' : ''}`}>
                  <td className="px-4 py-2 font-medium text-slate-700">{p.numero_parcela === 0 ? 'Entrada' : '#' + p.numero_parcela}</td>
                  <td className="px-4 py-2 text-slate-500">{contratoLabel(p.contrato_id)}</td>
                  <td className="px-4 py-2 text-right text-slate-500">{formatCurrency(p.valor_original)}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.valor_atualizado || p.valor_original)}</td>
                  <td className="px-4 py-2 text-slate-500">{formatDate(p.data_vencimento)}</td>
                  <td className="px-4 py-2 text-slate-500">{formatDate(p.data_pagamento)}</td>
                  <td className="px-4 py-2 text-center">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${overdue ? statusColors.atrasada : statusColors[p.status]}`}>
                      {overdue ? 'Atrasada' : statusLabels[p.status]}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    {p.status === 'pendente' && (
                      <div className="inline-flex gap-1">
                        <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white" onClick={() => openPay(p)}>
                          <DollarSign className="w-3 h-3 mr-1" /> Receber
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs" disabled={payingId === p.id} onClick={() => handleOnlinePay(p)}>
                          <CreditCard className="w-3 h-3 mr-1" /> {payingId === p.id ? 'Gerando...' : 'Online'}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={8} className="py-8 text-center text-slate-400">Nenhuma parcela encontrada.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.slice(0, 200).map(p => {
          const overdue = p.status === 'pendente' && p.data_vencimento && new Date(p.data_vencimento) < now;
          return (
            <div key={p.id} className={`bg-white rounded-xl border p-4 space-y-2 ${overdue ? 'border-red-200 bg-red-50/30' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">{p.numero_parcela === 0 ? 'Entrada' : 'Parcela #' + p.numero_parcela}</p>
                  <p className="text-xs text-slate-400 truncate">{contratoLabel(p.contrato_id)}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${overdue ? statusColors.atrasada : statusColors[p.status]}`}>{overdue ? 'Atrasada' : statusLabels[p.status]}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-700">{formatCurrency(p.valor_atualizado || p.valor_original)}</p>
                  <p className="text-xs text-slate-400">Venc.: {formatDate(p.data_vencimento)}{p.data_pagamento ? ` · Pago: ${formatDate(p.data_pagamento)}` : ''}</p>
                </div>
                {p.status === 'pendente' && (
                  <div className="flex gap-1 flex-shrink-0">
                    <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white" onClick={() => openPay(p)}>
                      <DollarSign className="w-3 h-3 mr-1" /> Receber
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={payingId === p.id} onClick={() => handleOnlinePay(p)}>
                      <CreditCard className="w-3 h-3 mr-1" /> {payingId === p.id ? '...' : 'Online'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="text-center text-slate-400 py-8">Nenhuma parcela encontrada.</p>}
      </div>

      <Dialog open={!!payDialog} onOpenChange={(v) => !v && setPayDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Registrar Pagamento</DialogTitle></DialogHeader>
          {payDialog && (
            <div className="space-y-4 py-2">
              <div className="bg-slate-50 rounded-lg p-3 text-sm">
                <p className="text-slate-400">Parcela {payDialog.numero_parcela === 0 ? 'Entrada' : '#' + payDialog.numero_parcela}</p>
                <p className="font-medium text-slate-700">{formatCurrency(payDialog.valor_atualizado || payDialog.valor_original)}</p>
                <p className="text-xs text-slate-400 mt-1">Vencimento: {formatDate(payDialog.data_vencimento)}</p>
              </div>
              <div><Label>Valor Pago</Label><Input type="number" value={payForm.valor_pago} onChange={e => setPayForm(f => ({ ...f, valor_pago: e.target.value }))} /></div>
              <div><Label>Data do Pagamento</Label><Input type="date" value={payForm.data_pagamento} onChange={e => setPayForm(f => ({ ...f, data_pagamento: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Juros</Label><Input type="number" value={payForm.juros} onChange={e => setPayForm(f => ({ ...f, juros: e.target.value }))} /></div>
                <div><Label>Multa</Label><Input type="number" value={payForm.multa} onChange={e => setPayForm(f => ({ ...f, multa: e.target.value }))} /></div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialog(null)}>Cancelar</Button>
            <Button onClick={handlePay} className="bg-green-600 hover:bg-green-700 text-white">Confirmar Pagamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}