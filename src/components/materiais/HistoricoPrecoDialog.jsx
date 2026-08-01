import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, TrendingUp, TrendingDown, Package } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function HistoricoPrecoDialog({ open, onOpenChange, material }) {
  const [loading, setLoading] = useState(false);
  const [historico, setHistorico] = useState([]);

  useEffect(() => {
    if (!open || !material?.id) return;
    setLoading(true);
    base44.entities.HistoricoPrecoMaterial.filter({ material_id: material.id }, 'data_registro', 500)
      .then((data) => {
        const sorted = [...(data || [])].sort((a, b) => (a.data_registro || '').localeCompare(b.data_registro || ''));
        setHistorico(sorted);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [open, material]);

  const chartData = historico.map(h => ({
    data: formatDate(h.data_registro),
    valor: h.valor_unitario,
    fornecedor: h.fornecedor_nome || '—',
  }));

  const primeiro = historico[0]?.valor_unitario || 0;
  const ultimo = historico[historico.length - 1]?.valor_unitario || 0;
  const variacao = primeiro > 0 ? ((ultimo - primeiro) / primeiro) * 100 : 0;
  const subiu = variacao >= 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#E07B39]" />
            Histórico de Preços — {material?.nome}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : historico.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm">Nenhum registro de histórico de preços encontrado.</p>
            <p className="text-xs mt-1">Os registros são criados automaticamente ao importar notas fiscais ou criar lançamentos de materiais.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Resumo */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
                <p className="text-xs text-slate-500">Primeiro Preço</p>
                <p className="text-sm font-bold text-slate-800 mt-1">{formatCurrency(primeiro)}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{historico[0] ? formatDate(historico[0].data_registro) : '—'}</p>
              </div>
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
                <p className="text-xs text-slate-500">Último Preço</p>
                <p className="text-sm font-bold text-slate-800 mt-1">{formatCurrency(ultimo)}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{historico[historico.length - 1] ? formatDate(historico[historico.length - 1].data_registro) : '—'}</p>
              </div>
              <div className={`rounded-lg border p-3 ${subiu ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
                <p className="text-xs text-slate-500">Variação</p>
                <div className="flex items-center gap-1 mt-1">
                  {subiu ? <TrendingUp className="w-4 h-4 text-red-500" /> : <TrendingDown className="w-4 h-4 text-green-500" />}
                  <p className={`text-sm font-bold ${subiu ? 'text-red-600' : 'text-green-600'}`}>
                    {variacao > 0 ? '+' : ''}{variacao.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>

            {/* Gráfico */}
            {chartData.length >= 2 && (
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-700 mb-3">Evolução do Valor Unitário</p>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="data" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" tickFormatter={(v) => `R$ ${v.toFixed(0)}`} />
                    <Tooltip
                      formatter={(v) => [formatCurrency(v), 'Valor Unitário']}
                      contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="valor" stroke="#E07B39" strokeWidth={2} dot={{ r: 3, fill: '#E07B39' }} name="Valor Unitário" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Tabela detalhada */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs uppercase">
                      <th className="text-left px-3 py-2 font-medium">Data</th>
                      <th className="text-right px-3 py-2 font-medium">Valor Unit.</th>
                      <th className="text-right px-3 py-2 font-medium">Qtd.</th>
                      <th className="text-left px-3 py-2 font-medium">Fornecedor</th>
                      <th className="text-left px-3 py-2 font-medium">Origem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {[...historico].reverse().map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50/50">
                        <td className="px-3 py-2 text-slate-600">{formatDate(h.data_registro)}</td>
                        <td className="px-3 py-2 text-right font-medium text-slate-800 tabular-nums">{formatCurrency(h.valor_unitario)}</td>
                        <td className="px-3 py-2 text-right text-slate-500 tabular-nums">{h.quantidade || '—'}</td>
                        <td className="px-3 py-2 text-slate-500 truncate max-w-[180px]">{h.fornecedor_nome || '—'}</td>
                        <td className="px-3 py-2">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${h.origem === 'nfe' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                            {h.origem === 'nfe' ? 'NF-e' : 'Manual'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}