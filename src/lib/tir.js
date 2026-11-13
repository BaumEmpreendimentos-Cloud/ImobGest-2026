import { buildFluxo, toMonthKey } from '@/lib/fluxoCaixa';

// Data em que o lançamento impacta o caixa
function dataCaixa(l) {
  if (l.status === 'pago' && l.data_pagamento) return l.data_pagamento;
  return l.data_prevista_pagamento || l.data_vencimento;
}

// VPL do fluxo mensal a uma taxa mensal
function vpl(rate, fluxos) {
  return fluxos.reduce((s, f, i) => s + f / Math.pow(1 + rate, i), 0);
}

// TIR mensal por bisseção (retorna null quando não há solução)
function tirMensal(fluxos) {
  if (!fluxos.some((f) => f > 0) || !fluxos.some((f) => f < 0)) return null;
  let lo = -0.9999;
  let hi = 1;
  let fLo = vpl(lo, fluxos);
  let fHi = vpl(hi, fluxos);
  let tentativas = 0;
  while (fLo * fHi > 0 && hi < 1e6 && tentativas < 60) {
    hi *= 2;
    fHi = vpl(hi, fluxos);
    tentativas++;
  }
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = vpl(mid, fluxos);
    if (Math.abs(fMid) < 1e-7) return mid;
    if (fMid * fLo < 0) {
      hi = mid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

// TIR do projeto (mensal e anualizada) sobre o fluxo de caixa do projeto.
// Período: do mês de aquisição do terreno até o último lançamento que impacta o caixa.
// O valor do terreno entra como saída de caixa no mês de aquisição.
export function calcularTir({ empreendimento, lancamentos, parcelas = [] }) {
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
  if (!inicioKey || !fimKey) return { tirAnual: null, tirMensal: null, inicioKey, fimKey, periodoMeses: 0 };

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

  const fluxos = fluxo.rows.map((r) => r.saldoMes);
  fluxos[0] -= emp.valor_terreno || 0;

  const mensal = tirMensal(fluxos);
  return {
    tirMensal: mensal,
    tirAnual: mensal == null ? null : (Math.pow(1 + mensal, 12) - 1) * 100,
    inicioKey: fluxo.rows[0]?.key || inicioKey,
    fimKey,
    periodoMeses: fluxo.rows.length,
  };
}