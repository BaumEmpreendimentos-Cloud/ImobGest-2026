import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import { ArrowLeft, FileText, TrendingUp, ArrowDownCircle, Wallet, Receipt, ShieldAlert, TrendingDown, Ban } from 'lucide-react';
import AmortizacaoDialog from '@/components/contratos/AmortizacaoDialog';
import CancelarParcelasDialog from '@/components/contratos/CancelarParcelasDialog';

const INDICE_NAMES = ['INCC', 'IPCA', 'CDI', 'IGP-M', 'SELIC', 'outros'];

function firstBusinessDay(year, month) {
  const date = new Date(year, month, 1);
  const day = date.getDay();
  if (day === 6) date.setDate(3);
  else if (day === 0) date.setDate(2);
  return date;
}

export default function ExtratoContrato() {
  const { id } = useParams();
  const [contrato, setContrato] = useState(null);
  const [parcelas, setParcelas] = useState([]);
  const [indices, setIndices] = useState([]);
  const [comprador, setComprador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amortOpen, setAmortOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const loadData = async (skipLoading) => {
    if (!skipLoading) setLoading(true);
    try {
      const cont = await base44.entities.Contrato.get(id);
      const parcs = await base44.entities.Parcela.filter({ contrato_id: id });

      let indiceNome = cont.indice_id;
      if (indiceNome && !INDICE_NAMES.includes(indiceNome)) {
        try {
          const ind = await base44.entities.IndiceMonetario.get(indiceNome);
          if (ind) indiceNome = ind.nome;
        } catch (e) { /* might be an old ID */ }
      }

      const inds = indiceNome && INDICE_NAMES.includes(indiceNome)
        ? await base44.entities.IndiceMonetario.filter({ nome: indiceNome })
        : [];

      let comp = null;
      if (cont.comprador_id) {
        try { comp = await base44.entities.Comprador.get(cont.comprador_id); } catch (e) {}
      }

      setContrato(cont);
      setParcelas(parcs);
      setIndices(inds);
      setComprador(comp);
    } catch (e) { console.error(e); }
    if (!skipLoading) setLoading(false);
  };

  useEffect(() => { loadData(); }, [id]);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;
  if (!contrato) return (
    <div className="p-8 text-center">
      <p className="text-slate-400 mb-4">Contrato não encontrado.</p>
      <Link to="/contratos"><Button variant="outline">Voltar</Button></Link>
    </div>
  );

  const valorTotal = contrato.valor_total || 0;
  const valorEntrada = contrato.valor_entrada || 0;
  const dataAssinatura = contrato.data_assinatura ? new Date(contrato.data_assinatura + 'T00:00:00') : new Date();
  const indiceNome = INDICE_NAMES.includes(contrato.indice_id) ? contrato.indice_id : (indices[0]?.nome || '');

  const indexMap = {};
  indices.forEach(i => {
    const ref = (i.mes_referencia || '').replace('/', '-');
    if (/^\d{4}-\d{2}$/.test(ref)) indexMap[ref] = i.valor || 0;
  });

  const paidParcels = parcelas
    .filter(p => p.status === 'paga' && p.data_pagamento)
    .sort((a, b) => new Date(a.data_pagamento) - new Date(b.data_pagamento));

  const extrato = [];
  let saldo = valorTotal;

  extrato.push({
    data: contrato.data_assinatura,
    descricao: 'Valor inicial do contrato',
    valor: valorTotal,
    tipo: 'inicial',
    saldo,
  });

  const entradaParcela = parcelas.find(p => p.numero_parcela === 0);
  if (valorEntrada > 0 && entradaParcela && entradaParcela.status === 'paga') {
    saldo -= valorEntrada;
    extrato.push({
      data: entradaParcela.data_pagamento,
      descricao: 'Pagamento de entrada',
      valor: -valorEntrada,
      tipo: 'pagamento',
      saldo,
    });
  } else if (valorEntrada > 0 && !entradaParcela) {
    saldo -= valorEntrada;
    extrato.push({
      data: contrato.data_assinatura,
      descricao: 'Pagamento de entrada',
      valor: -valorEntrada,
      tipo: 'pagamento',
      saldo,
    });
  }

  const startYear = dataAssinatura.getFullYear();
  const startMonth = dataAssinatura.getMonth();

  // Início da atualização monetária: 1º dia útil do primeiro mês completo após a assinatura.
  // Se informado no contrato, usa o campo; senão, fallback = 1º dia útil de (assinatura + 2 meses).
  let baseDate;
  if (contrato.data_base_atualizacao) {
    baseDate = new Date(contrato.data_base_atualizacao + 'T00:00:00');
  } else {
    baseDate = firstBusinessDay(dataAssinatura.getFullYear(), dataAssinatura.getMonth() + 2);
  }
  const baseYear = baseDate.getFullYear();
  const baseMonth = baseDate.getMonth();

  const allIndexMonths = Object.keys(indexMap).sort();
  const lastIndexMonth = allIndexMonths.length > 0 ? allIndexMonths[allIndexMonths.length - 1] : null;
  const now = new Date();
  const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const endStr = (lastIndexMonth && lastIndexMonth > nowStr) ? lastIndexMonth : nowStr;
  const [endYear, endMonthNum] = endStr.split('-').map(Number);
  const endMonth = endMonthNum - 1;

  for (let y = startYear; y <= endYear; y++) {
    const mStart = (y === startYear) ? startMonth : 0;
    const mEnd = (y === endYear) ? endMonth : 11;
    for (let m = mStart; m <= mEnd; m++) {
      // Atualização aplicada a partir do mês base, usando o índice do mês anterior
      const isAfterBase = (y > baseYear) || (y === baseYear && m >= baseMonth);
      if (isAfterBase) {
        const prev = new Date(y, m - 1, 1);
        const prevRef = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
        const indexValor = indexMap[prevRef];
        if (indexValor != null && saldo > 0) {
          const atualizacao = saldo * (indexValor / 100);
          saldo += atualizacao;
          const bd = firstBusinessDay(y, m);
          extrato.push({
            data: bd.toISOString().split('T')[0],
            descricao: `Atualização monetária — ${indiceNome} ${prevRef.replace('-', '/')} ${indexValor.toFixed(2)}%`,
            valor: atualizacao,
            tipo: 'atualizacao',
            saldo,
          });
        }
      }

      const monthParcels = paidParcels.filter(p => {
        const pd = new Date(p.data_pagamento);
        return pd.getFullYear() === y && pd.getMonth() === m && p.numero_parcela !== 0;
      });
      monthParcels.forEach(p => {
        const valorPago = p.valor_pago || p.valor_atualizado || p.valor_original || 0;
        saldo -= valorPago;
        extrato.push({
          data: p.data_pagamento,
          descricao: p.numero_parcela >= 500 ? 'Amortização Extraordinária' : `Pagamento parcela ${p.numero_parcela}`,
          valor: -valorPago,
          tipo: p.numero_parcela >= 500 ? 'amortizacao' : 'pagamento',
          saldo,
        });
      });
    }
  }

  const cancelledParcels = parcelas
    .filter(p => p.status === 'cancelada')
    .sort((a, b) => new Date(a.data_cancelamento || a.data_vencimento) - new Date(b.data_cancelamento || b.data_vencimento));
  if (cancelledParcels.length > 0) {
    const totalCancelado = cancelledParcels.reduce((s, p) => s + (p.valor_atualizado || p.valor_original || 0), 0);
    saldo += totalCancelado;
    const ultimaData = cancelledParcels[cancelledParcels.length - 1].data_cancelamento || cancelledParcels[cancelledParcels.length - 1].data_vencimento;
    const motivos = Array.from(new Set(cancelledParcels.map(p => p.motivo_cancelamento).filter(Boolean)));
    extrato.push({
      data: ultimaData,
      descricao: `Cancelamento de ${cancelledParcels.length} parcela(s)${motivos.length ? ' — ' + motivos.join('; ') : ''}`,
      valor: totalCancelado,
      tipo: 'cancelamento',
      saldo,
    });
  }

  const totalPago = extrato.filter(e => e.tipo === 'pagamento' || e.tipo === 'amortizacao').reduce((s, e) => s + Math.abs(e.valor), 0);
  const totalAtualizacoes = extrato.filter(e => e.tipo === 'atualizacao').reduce((s, e) => s + e.valor, 0);
  const todayStr = new Date().toISOString().split('T')[0];
  const futureParcels = parcelas
    .filter(p => (p.status === 'pendente' || p.status === 'atrasada') && ((p.numero_parcela >= 1 && p.numero_parcela < 500) || p.numero_parcela >= 900) && (p.data_vencimento || '') >= todayStr)
    .sort((a, b) => a.numero_parcela - b.numero_parcela);
  const pendingParcels = parcelas.filter(p => p.status !== 'paga' && p.status !== 'cancelada').sort((a, b) => new Date(a.data_vencimento || '2099-12-31') - new Date(b.data_vencimento || '2099-12-31'));

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/contratos">
          <Button variant="ghost" size="icon" className="h-9 w-9"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Extrato do Contrato</h1>
          <p className="text-slate-500 text-sm mt-0.5">{contrato.numero_contrato} — {comprador?.nome || '—'}</p>
        </div>
        {contrato.status !== 'rescindido' && (
          <div className="ml-auto flex gap-2">
            {futureParcels.length > 0 && (
              <Button onClick={() => setCancelOpen(true)} variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
                <Ban className="w-4 h-4 mr-1" /> Cancelar Parcelas
              </Button>
            )}
            <Button onClick={() => setAmortOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
              <TrendingDown className="w-4 h-4 mr-1" /> Amortização
            </Button>
          </div>
        )}
      </div>

      {contrato.status === 'rescindido' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            <h2 className="font-semibold text-red-700">Contrato Rescindido</h2>
            <span className="text-xs text-red-400 ml-auto">{contrato.data_rescisao ? formatDate(contrato.data_rescisao) : ''}</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-red-400 mb-0.5">Valor Recebido</p>
              <p className="text-sm font-bold text-slate-700">{formatCurrency(contrato.valor_recebido_rescisao || 0)}</p>
            </div>
            <div>
              <p className="text-xs text-red-400 mb-0.5">Multa Retida</p>
              <p className="text-sm font-bold text-red-600">{formatCurrency(contrato.valor_multa || 0)}</p>
            </div>
            <div>
              <p className="text-xs text-red-400 mb-0.5">Valor Devolvido</p>
              <p className="text-sm font-bold text-green-600">{formatCurrency(contrato.valor_devolvido || 0)}</p>
            </div>
            <div>
              <p className="text-xs text-red-400 mb-0.5">Lançamento Financeiro</p>
              <p className="text-sm font-bold text-slate-700">DIS{contrato.numero_contrato}</p>
            </div>
          </div>
          {contrato.motivo_rescisao && (
            <p className="text-xs text-slate-500 mt-3"><strong>Motivo:</strong> {contrato.motivo_rescisao}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><FileText className="w-4 h-4 text-slate-400" /><p className="text-xs text-slate-400">Valor Total</p></div>
          <p className="text-lg font-bold text-slate-700">{formatCurrency(valorTotal)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><ArrowDownCircle className="w-4 h-4 text-green-500" /><p className="text-xs text-slate-400">Total Pago</p></div>
          <p className="text-lg font-bold text-green-600">{formatCurrency(totalPago)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-blue-500" /><p className="text-xs text-slate-400">Atualizações</p></div>
          <p className="text-lg font-bold text-blue-600">{formatCurrency(totalAtualizacoes)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Saldo Devedor</p></div>
          <p className="text-lg font-bold text-red-600">{formatCurrency(saldo)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#E07B39]" />
          <h2 className="font-semibold text-slate-700 text-sm">Demonstrativo de Evolução do Saldo</h2>
        </div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
              <tr>
                <th className="text-left px-4 py-2">Data</th>
                <th className="text-left px-4 py-2">Descrição</th>
                <th className="text-right px-4 py-2">Crédito</th>
                <th className="text-right px-4 py-2">Débito</th>
                <th className="text-right px-4 py-2">Saldo Devedor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {extrato.map((row, i) => (
                <tr key={i} className={`hover:bg-slate-50 ${row.tipo === 'inicial' ? 'bg-orange-50/50 font-medium' : ''}`}>
                  <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{formatDate(row.data)}</td>
                  <td className="px-4 py-2 text-slate-700">
                    {row.tipo === 'atualizacao' && <TrendingUp className="w-3 h-3 inline mr-1 text-blue-500" />}
                    {row.tipo === 'pagamento' && <ArrowDownCircle className="w-3 h-3 inline mr-1 text-green-500" />}
                    {row.tipo === 'amortizacao' && <TrendingDown className="w-3 h-3 inline mr-1 text-blue-500" />}
                    {row.tipo === 'cancelamento' && <Ban className="w-3 h-3 inline mr-1 text-red-500" />}
                    {row.descricao}
                  </td>
                  <td className="px-4 py-2 text-right text-blue-600 tabular-nums">{row.valor > 0 ? formatCurrency(row.valor) : '—'}</td>
                  <td className="px-4 py-2 text-right text-green-600 tabular-nums">{row.valor < 0 ? formatCurrency(Math.abs(row.valor)) : '—'}</td>
                  <td className="px-4 py-2 text-right font-medium text-slate-700 tabular-nums">{formatCurrency(row.saldo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pendingParcels.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="font-semibold text-slate-700 text-sm">Parcelas Pendentes ({pendingParcels.length})</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Parcela</th>
                <th className="text-left px-4 py-2">Vencimento</th>
                <th className="text-right px-4 py-2">Valor Original</th>
                <th className="text-right px-4 py-2">Valor Atualizado</th>
                <th className="text-center px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pendingParcels.map(p => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-700">{p.numero_parcela === 0 ? 'Entrada' : `#${p.numero_parcela}`}</td>
                  <td className="px-4 py-2 text-slate-500">{formatDate(p.data_vencimento)}</td>
                  <td className="px-4 py-2 text-right text-slate-500 tabular-nums">{formatCurrency(p.valor_original)}</td>
                  <td className="px-4 py-2 text-right font-medium text-slate-700 tabular-nums">{formatCurrency(p.valor_atualizado)}</td>
                  <td className="px-4 py-2 text-center"><span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[p.status]}`}>{statusLabels[p.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AmortizacaoDialog
        contrato={contrato}
        open={amortOpen}
        onOpenChange={setAmortOpen}
        onAmortized={() => loadData(true)}
      />
      <CancelarParcelasDialog
        contrato={contrato}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onCanceled={() => loadData(true)}
      />
    </div>
  );
}