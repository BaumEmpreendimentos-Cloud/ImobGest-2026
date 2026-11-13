import { buildFluxo, toMonthKey } from '@/lib/fluxoCaixa';

// Data em que o lançamento impacta o caixa
function dataCaixa(l) {
  if (l.status === 'pago' && l.data_pagamento) return l.data_pagamento;
  return l.data_prevista_pagamento || l.data_vencimento;
}

// ROE do projeto = lucro líquido / capital empregado
// Capital empregado = maior caixa utilizado no fluxo de caixa do projeto + valor do terreno
// Período: do mês de aquisição do terreno até o último lançamento que impacta o caixa
export function calcularRoe({ empreendimento, lancamentos, parcelas = [], lucroLiquido = 0 }) {
  const emp = empreendimento;
  const empLans = (lancamentos || []).filter((l) => l.empreendimento_id === emp.id);
  const empPars = (parcelas || []).filter((p) => p.empreendimento_id === emp.id);

  const meses = [
    ...empLans.map((l) => toMonthKey(dataCaixa(l))),
    ...empLans.map((l) => toMonthKey(l.recorrencia_fim)),
    ...empPars.map((p) => toMonthKey(p.status === 'paga' && p.data_pagamento ? p.data_pagamento : p.data_vencimento)),
  ].filter(Boolean).sort();

  const inicioKey = toMonthKey(emp.data_compra_terreno) || meses[0];
  const fimKey = meses[meses.length - 1] || inicioKey;

  const valorTerreno = emp.valor_terreno || 0;

  if (!inicioKey || !fimKey) {
    return { roe: null, capitalEmpregado: valorTerreno, maiorCaixaUtilizado: 0, valorTerreno, inicioKey, fimKey };
  }

  const fluxo = buildFluxo({
    lancamentos: empLans,
    parcelas: empPars,
    obras: [],
    cronogramas: [],
    obraId: emp.id,
    startKey: inicioKey < fimKey ? inicioKey : fimKey,
    endKey: fimKey,
    saldoInicial: 0,
    saldosMensais: {},
  });

  const menorSaldo = fluxo.rows.reduce((min, r) => Math.min(min, r.saldoAcumulado), 0);
  const maiorCaixaUtilizado = Math.max(0, -menorSaldo);
  const capitalEmpregado = maiorCaixaUtilizado + valorTerreno;
  const roe = capitalEmpregado > 0 ? (lucroLiquido / capitalEmpregado) * 100 : null;

  return { roe, capitalEmpregado, maiorCaixaUtilizado, valorTerreno, inicioKey: fluxo.rows[0]?.key || inicioKey, fimKey };
}