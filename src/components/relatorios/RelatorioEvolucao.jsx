import React from 'react';
import { HardHat, Package, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

export default function RelatorioEvolucao({ empreendimentos, lancamentos }) {
  const previstoMaoObra = empreendimentos.reduce(
    (s, e) => s + (e.custo_mao_obra_m2 || 0) * (e.metragem_construir || 0),
    0
  );
  const previstoMaterial = empreendimentos.reduce(
    (s, e) => s + ((e.custo_m2 || 0) - (e.custo_mao_obra_m2 || 0)) * (e.metragem_construir || 0),
    0
  );
  const pagoMaoObra = lancamentos
    .filter((l) => l.tipo === 'despesa' && l.categoria === 'mao_de_obra' && l.status === 'pago')
    .reduce((s, l) => s + (l.valor || 0), 0);
  const pagoMaterial = lancamentos
    .filter((l) => l.tipo === 'despesa' && l.categoria === 'material' && l.status === 'pago')
    .reduce((s, l) => s + (l.valor || 0), 0);

  const rows = [
    {
      label: 'MÃO DE OBRA',
      icon: HardHat,
      previsto: previstoMaoObra,
      pago: pagoMaoObra,
      aPagar: Math.max(previstoMaoObra - pagoMaoObra, 0),
    },
    {
      label: 'MATERIAIS',
      icon: Package,
      previsto: previstoMaterial,
      pago: pagoMaterial,
      aPagar: Math.max(previstoMaterial - pagoMaterial, 0),
    },
  ];

  const totalPrevisto = rows.reduce((s, r) => s + r.previsto, 0);
  const totalPago = rows.reduce((s, r) => s + r.pago, 0);
  const totalAPagar = rows.reduce((s, r) => s + r.aPagar, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-[#E07B39]" />
        <h2 className="font-semibold text-slate-700 text-sm">Relatório de Evolução</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Categoria</th>
              <th className="text-right px-4 py-2">Previsto</th>
              <th className="text-right px-4 py-2">Pago</th>
              <th className="text-right px-4 py-2">A Pagar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((r) => {
              const Icon = r.icon;
              const pct = r.previsto > 0 ? (r.pago / r.previsto) * 100 : 0;
              return (
                <tr key={r.label} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-400" />
                      <span className="font-medium text-slate-700">{r.label}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{formatCurrency(r.previsto)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-green-600 font-medium tabular-nums">{formatCurrency(r.pago)}</span>
                    <span className="block text-[10px] text-slate-400">{pct.toFixed(1)}% do previsto</span>
                  </td>
                  <td className="px-4 py-3 text-right text-red-600 font-medium tabular-nums">{formatCurrency(r.aPagar)}</td>
                </tr>
              );
            })}
            <tr className="bg-slate-50 font-semibold">
              <td className="px-4 py-3 text-slate-700">Total</td>
              <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{formatCurrency(totalPrevisto)}</td>
              <td className="px-4 py-3 text-right text-green-600 tabular-nums">{formatCurrency(totalPago)}</td>
              <td className="px-4 py-3 text-right text-red-600 tabular-nums">{formatCurrency(totalAPagar)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400 mt-3">
        A Pagar = Previsto (orçamento de obra) − Pago (lançamentos pagos nas categorias Material e Mão de Obra).
      </p>
    </div>
  );
}