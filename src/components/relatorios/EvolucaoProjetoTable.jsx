import React from 'react';
import { Package, HardHat, TrendingUp, HandCoins } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

export default function EvolucaoProjetoTable({ empreendimento, lancamentos, contratos }) {
  const emp = empreendimento;
  const metragem = emp.metragem_construir || 0;
  const custoMaterialM2 = (emp.custo_m2 || 0) - (emp.custo_mao_obra_m2 || 0);
  const custoMaoObraM2 = emp.custo_mao_obra_m2 || 0;

  const pagoPorCat = (cats) => lancamentos
    .filter(l => l.empreendimento_id === emp.id && l.tipo === 'despesa' && l.status === 'pago' && cats.includes(l.categoria))
    .reduce((s, l) => s + (l.valor || 0), 0);

  const materialPrevisto = custoMaterialM2 * metragem;
  const materialPago = pagoPorCat(['vendas', 'obra', 'material', 'servico', 'administrativo', 'marketing', 'impostos', 'outros']);
  const materialAPagar = Math.max(materialPrevisto - materialPago, 0);

  const maoObraPrevisto = custoMaoObraM2 * metragem;
  const maoObraPago = pagoPorCat(['mao_de_obra']);
  const maoObraAPagar = Math.max(maoObraPrevisto - maoObraPago, 0);

  // Corretagem: previsto = soma das comissões calculadas nos contratos (exclui rescindidos)
  const corretagemPrevisto = (contratos || [])
    .filter(c => c.empreendimento_id === emp.id && c.status !== 'rescindido')
    .reduce((s, c) => s + (c.comissao_calculada || 0), 0);
  const corretagemPago = pagoPorCat(['corretagem']);
  const corretagemAPagar = Math.max(corretagemPrevisto - corretagemPago, 0);

  const totalPrevisto = materialPrevisto + maoObraPrevisto + corretagemPrevisto;
  const totalPago = materialPago + maoObraPago + corretagemPago;
  const totalAPagar = materialAPagar + maoObraAPagar + corretagemAPagar;

  const rows = [
    { icon: Package, label: 'MATERIAIS', previsto: materialPrevisto, pago: materialPago, aPagar: materialAPagar },
    { icon: HardHat, label: 'MÃO DE OBRA', previsto: maoObraPrevisto, pago: maoObraPago, aPagar: maoObraAPagar },
    { icon: HandCoins, label: 'CORRETAGEM', previsto: corretagemPrevisto, pago: corretagemPago, aPagar: corretagemAPagar },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <TrendingUp className="w-3.5 h-3.5 text-[#f59e0b]" />
        <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Relatório de Evolução</h4>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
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
                      <Icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="font-medium text-slate-700">{r.label}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{formatCurrency(r.previsto)}</td>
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
      <p className="text-xs text-slate-400 mt-2">
        A Pagar = Previsto − Pago (lançamentos pagos). Corretagem: previsto = soma das comissões dos contratos.
      </p>
    </div>
  );
}