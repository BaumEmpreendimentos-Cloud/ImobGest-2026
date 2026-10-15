import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format';
import { Plus, ArrowLeft, ClipboardList, Eye, Pencil, Wallet, CheckCircle2, Clock, TrendingDown } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { getEmpresaId } from '@/lib/empresaContext';
import ControleAuxiliarFormDialog from '@/components/controlesAuxiliares/ControleAuxiliarFormDialog';
import ControleAuxiliarDetailDialog from '@/components/controlesAuxiliares/ControleAuxiliarDetailDialog';
import PrintButton from '@/components/PrintButton';

export default function ControlesAuxiliares() {
  const { empreendimentoId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [controles, setControles] = useState([]);
  const [empreendimento, setEmpreendimento] = useState(null);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailControle, setDetailControle] = useState(null);
  const [totais, setTotais] = useState({});
  const printRef = useRef(null);

  const loadData = useCallback(async () => {
    if (!empreendimentoId) return;
    setLoading(true);
    try {
      const [ctrls, emp, dets, fors] = await Promise.all([
        base44.entities.ControleAuxiliar.filter({ empreendimento_id: empreendimentoId }, '-created_date', 500),
        base44.entities.Empreendimento.get(empreendimentoId).catch(() => null),
        base44.entities.DetalhamentoFase.filter({ ativo: true }, 'nome', 500),
        base44.entities.Fornecedor.filter({}, 'nome', 500),
      ]);
      setControles(ctrls || []);
      setEmpreendimento(emp);
      setDetalhamentos(dets || []);
      setFornecedores(fors || []);

      // Fetch totals for each control
      const totaisMap = {};
      await Promise.all((ctrls || []).map(async (c) => {
        try {
          const filters = {
            empreendimento_id: empreendimentoId,
            detalhamento_id: c.detalhamento_id,
            tipo: 'despesa',
          };
          if (c.fornecedor_id) filters.fornecedor_id = c.fornecedor_id;
          const lans = await base44.entities.LancamentoFinanceiro.filter(filters, '-data_vencimento', 500);
          const pago = (lans || []).filter(l => l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);
          const pendente = (lans || []).filter(l => l.status === 'pendente').reduce((s, l) => s + (l.valor || 0), 0);
          totaisMap[c.id] = { pago, pendente, total: pago + pendente, count: (lans || []).length };
        } catch {
          totaisMap[c.id] = { pago: 0, pendente: 0, total: 0, count: 0 };
        }
      }));
      setTotais(totaisMap);
    } catch (err) {
      toast({ title: 'Erro ao carregar controles', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [empreendimentoId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaved = () => {
    loadData();
  };

  const handleDeleted = () => {
    loadData();
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (controle) => {
    setEditing(controle);
    setFormOpen(true);
  };

  const totalOrcado = controles.reduce((s, c) => s + (c.valor_orcado || 0), 0);
  const totalGasto = Object.values(totais).reduce((s, t) => s + (t.total || 0), 0);
  const totalSaldo = totalOrcado - totalGasto;

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
    </div>
  );

  return (
    <div ref={printRef} className="p-6 lg:p-8 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/financeiro')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Controles Auxiliares</h1>
            <p className="text-slate-500 text-sm mt-1">
              {empreendimento?.nome || 'Projeto'} — Acompanhamento de despesas por insumo
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <PrintButton
            contentRef={printRef}
            title="Controles Auxiliares"
            subtitle={empreendimento?.nome ? `${empreendimento.nome} — Acompanhamento de despesas por insumo` : 'Acompanhamento de despesas por insumo'}
          />
          <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Controle
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-blue-500" /><p className="text-xs text-slate-400">Total Orçado</p></div>
          <p className="text-lg font-bold text-blue-700">{formatCurrency(totalOrcado)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-red-500" /><p className="text-xs text-slate-400">Total Gasto</p></div>
          <p className="text-lg font-bold text-red-600">{formatCurrency(totalGasto)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1"><ClipboardList className="w-4 h-4 text-slate-500" /><p className="text-xs text-slate-400">Saldo Total</p></div>
          <p className={`text-lg font-bold ${totalSaldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(totalSaldo)}</p>
        </div>
      </div>

      {/* Controls list */}
      {controles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Nenhum controle auxiliar criado</p>
          <p className="text-slate-400 text-sm mt-1">Crie um controle para acompanhar despesas específicas do projeto</p>
          <Button onClick={openCreate} className="mt-4 bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Criar Primeiro Controle
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {controles.map(c => {
            const t = totais[c.id] || { pago: 0, pendente: 0, total: 0, count: 0 };
            const saldo = (c.valor_orcado || 0) - t.total;
            const pctOrcado = c.valor_orcado > 0 ? Math.min((t.total / c.valor_orcado) * 100, 100) : 0;
            return (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setDetailControle(c)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-800 truncate">{c.nome}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{c.detalhamento_nome || 'Sem insumo'}</p>
                  </div>
                  <div className="flex gap-1 ml-2" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                    </Button>
                  </div>
                </div>

                {c.fornecedor_nome && (
                  <p className="text-xs text-slate-400 mb-2">Fornecedor: {c.fornecedor_nome}</p>
                )}

                <div className="space-y-2 mb-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Orçado:</span>
                    <span className="font-medium text-slate-700">{formatCurrency(c.valor_orcado || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-green-500" /> Pago:</span>
                    <span className="font-medium text-green-600">{formatCurrency(t.pago)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3 text-amber-500" /> Pendente:</span>
                    <span className="font-medium text-amber-600">{formatCurrency(t.pendente)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t">
                    <span className="text-slate-500">Saldo:</span>
                    <span className={`font-bold ${saldo >= 0 ? 'text-blue-700' : 'text-red-600'}`}>{formatCurrency(saldo)}</span>
                  </div>
                </div>

                {/* Progress bar */}
                {c.valor_orcado > 0 && (
                  <div className="w-full bg-slate-100 rounded-full h-2 mb-2">
                    <div
                      className={`h-2 rounded-full ${pctOrcado > 100 ? 'bg-red-500' : pctOrcado > 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${pctOrcado}%` }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{t.count} lançamento(s)</span>
                  <span className="flex items-center gap-1 text-[#1B3A5C]">
                    <Eye className="w-3 h-3" /> Ver detalhes
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ControleAuxiliarFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
        empreendimentoId={empreendimentoId}
        detalhamentos={detalhamentos}
        fornecedores={fornecedores}
        editing={editing}
      />

      <ControleAuxiliarDetailDialog
        open={!!detailControle}
        onClose={() => setDetailControle(null)}
        controle={detailControle}
        onEdit={openEdit}
        onDeleted={handleDeleted}
      />
    </div>
  );
}