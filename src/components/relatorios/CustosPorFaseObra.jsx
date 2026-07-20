import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, ExternalLink } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

const cleanFaseName = (nome) => {
  if (!nome) return 'Não classificado';
  const limpo = String(nome).replace(/^\d+\s*-\s*/, '').trim();
  return limpo || 'Não classificado';
};

export default function CustosPorFaseObra({ empreendimentoId, lancamentos, itensNota }) {
  const filteredItens = itensNota.filter(i => i.empreendimento_id === empreendimentoId);
  const lancamentosComNota = new Set(filteredItens.map(i => i.lancamento_id).filter(Boolean));
  const custosPorFase = {};
  // Itens de notas fiscais eletrônicas (custo por item, com fase de obra)
  filteredItens.forEach(i => {
    const fase = cleanFaseName(i.fase_obra_nome);
    custosPorFase[fase] = (custosPorFase[fase] || 0) + (i.valor_total || 0);
  });
  // Lançamentos manuais e importados (despesas), sem duplicar notas já contadas via itens
  lancamentos
    .filter(l => l.empreendimento_id === empreendimentoId && l.tipo === 'despesa' && !lancamentosComNota.has(l.id))
    .forEach(l => {
      const fase = cleanFaseName(l.fase_obra_nome);
      custosPorFase[fase] = (custosPorFase[fase] || 0) + (l.valor || 0);
    });
  const data = Object.entries(custosPorFase)
    .map(([fase, valor]) => ({ fase, valor: Math.round(valor * 100) / 100 }))
    .sort((a, b) => b.valor - a.valor);
  const total = data.reduce((s, d) => s + d.valor, 0);

  return (
    <div className="border-t border-slate-100 pt-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#E07B39]" />
          <h4 className="font-semibold text-slate-700 text-sm">Custos por Fase de Obra</h4>
        </div>
        <Link
          to={`/custos-materiais/${empreendimentoId}`}
          className="text-xs text-[#1B3A5C] hover:underline flex items-center gap-1"
        >
          Detalhar por material/fornecedor <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
      {data.length > 0 ? (
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Fase</th>
              <th className="text-right px-4 py-2">Valor</th>
              <th className="text-right px-4 py-2 w-24">% do Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data.map(d => (
              <tr key={d.fase} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium text-slate-700">{d.fase}</td>
                <td className="px-4 py-2 text-right text-red-600">{formatCurrency(d.valor)}</td>
                <td className="px-4 py-2 text-right text-slate-500">{total > 0 ? ((d.valor / total) * 100).toFixed(1) : '0'}%</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-50 font-medium">
            <tr>
              <td className="px-4 py-2 text-slate-700">Total</td>
              <td className="px-4 py-2 text-right text-[#1B3A5C]">{formatCurrency(total)}</td>
              <td className="px-4 py-2 text-right text-slate-500">100%</td>
            </tr>
          </tfoot>
        </table>
      ) : (
        <p className="text-sm text-slate-400 text-center py-6">
          Nenhum custo por fase de obra encontrado. Vincule a fase de obra nos lançamentos ou nos itens de nota para visualizar.
        </p>
      )}
    </div>
  );
}