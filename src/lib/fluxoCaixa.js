// Funções puras de cálculo do Fluxo de Caixa (geral e por obra)

export function toMonthKey(d) {
  if (!d) return null;
  const date = d instanceof Date
    ? d
    : new Date(typeof d === 'string' && d.length <= 10 ? d + 'T00:00:00' : d);
  if (isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function buildMonthRange(startKey, endKey) {
  if (!startKey || !endKey) return [];
  let [sy, sm] = startKey.split('-').map(Number);
  const [ey, em] = endKey.split('-').map(Number);
  const out = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export function monthLabel(key) {
  if (!key) return '-';
  const [y, m] = key.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${nomes[Number(m) - 1] || ''}/${String(y).slice(2)}`;
}

// Desembolso previsto de uma obra: usa o cronograma lançado; se não houver,
// distribui o orçamento total da obra pelo prazo (em meses) a partir da data de início.
export function previstoDesembolso(obra, cronogramas) {
  const map = {};
  const rows = cronogramas.filter((c) => c.empreendimento_id === obra.id);
  if (rows.length) {
    rows.forEach((r) => {
      if (r.mes_referencia) map[r.mes_referencia] = (map[r.mes_referencia] || 0) + (r.valor_previsto || 0);
    });
  } else if (obra.data_inicio && obra.prazo_obra_meses && obra.orcamento_total_obra) {
    const start = new Date(obra.data_inicio + 'T00:00:00');
    const monthly = obra.orcamento_total_obra / obra.prazo_obra_meses;
    for (let i = 0; i < obra.prazo_obra_meses; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const key = toMonthKey(d);
      if (key) map[key] = (map[key] || 0) + monthly;
    }
  }
  return map;
}

function addBucket(key, tipo, valor, receitas, despesas) {
  if (!key) return;
  if (tipo === 'receita') receitas[key] = (receitas[key] || 0) + (valor || 0);
  else despesas[key] = (despesas[key] || 0) + (valor || 0);
}

export function buildFluxo({ lancamentos, parcelas, obras, cronogramas, obraId, startKey, endKey, saldoInicial, saldosMensais, saldoInicialMes }) {
  const months = buildMonthRange(startKey, endKey);
  const receitas = {};
  const despesas = {};
  const targetLans = obraId === 'all' ? lancamentos : lancamentos.filter((l) => l.empreendimento_id === obraId);

  targetLans.forEach((l) => {
    if (l.recorrente) {
      const base = l.data_prevista_pagamento || l.data_vencimento;
      if (!base) return;
      let d = new Date(base.length <= 10 ? base + 'T00:00:00' : base);
      let key = toMonthKey(d);
      const stopKey = l.recorrencia_fim ? toMonthKey(l.recorrencia_fim) : endKey;
      let guard = 0;
      while (key && key <= stopKey && guard < 600) {
        if (key >= startKey) addBucket(key, l.tipo, l.valor, receitas, despesas);
        const f = l.frequencia_recorrencia || 'mensal';
        if (f === 'mensal') d.setMonth(d.getMonth() + 1);
        else if (f === 'quinzenal') d.setDate(d.getDate() + 15);
        else if (f === 'semanal') d.setDate(d.getDate() + 7);
        else if (f === 'anual') d.setFullYear(d.getFullYear() + 1);
        else d.setMonth(d.getMonth() + 1);
        key = toMonthKey(d);
        guard++;
      }
    } else if (l.status === 'pago' && l.data_pagamento) {
      addBucket(toMonthKey(l.data_pagamento), l.tipo, l.valor, receitas, despesas);
    } else {
      addBucket(toMonthKey(l.data_prevista_pagamento || l.data_vencimento), l.tipo, l.valor, receitas, despesas);
    }
  });

  // Parcelas de vendas: pagas -> receita realizada no mês do pagamento;
  // pendentes -> receita prevista no mês do vencimento.
  const targetParc = obraId === 'all' ? (parcelas || []) : (parcelas || []).filter((p) => p.empreendimento_id === obraId);
  targetParc.forEach((p) => {
    if (!p) return;
    if (p.status === 'paga' && p.data_pagamento) {
      addBucket(toMonthKey(p.data_pagamento), 'receita', p.valor_pago || p.valor_atualizado || p.valor_original || 0, receitas, despesas);
    } else {
      addBucket(toMonthKey(p.data_vencimento), 'receita', p.valor_atualizado || p.valor_original || 0, receitas, despesas);
    }
  });

  const previsto = {};
  const targetObras = obraId === 'all' ? obras : obras.filter((o) => o.id === obraId);
  targetObras.forEach((o) => {
    const m = previstoDesembolso(o, cronogramas);
    Object.entries(m).forEach(([k, v]) => { previsto[k] = (previsto[k] || 0) + v; });
  });

  const saldosMap = saldosMensais || {};
  let acumulado = 0;
  const rows = months.map((k) => {
    if (obraId === 'all') {
      if (k in saldosMap) {
        acumulado = saldosMap[k];
      } else if (saldoInicialMes && k === saldoInicialMes) {
        acumulado = saldoInicial || 0;
      }
    }
    const r = receitas[k] || 0;
    const d = despesas[k] || 0;
    const prev = previsto[k] || 0;
    const saldoMes = r - d;
    acumulado += saldoMes;
    return { key: k, receitas: r, despesas: d, previstoCronograma: prev, saldoMes, saldoAcumulado: acumulado, desvio: d - prev };
  });

  const totals = rows.reduce((a, r) => ({
    receitas: a.receitas + r.receitas,
    despesas: a.despesas + r.despesas,
    previstoCronograma: a.previstoCronograma + r.previstoCronograma,
    saldoMes: a.saldoMes + r.saldoMes,
  }), { receitas: 0, despesas: 0, previstoCronograma: 0, saldoMes: 0 });

  const alertBase = saldoInicialMes || months[0] || '';
  const neg = rows.find((r) => r.key >= alertBase && r.saldoAcumulado < 0);
  const alerta = neg ? { mes: neg.key, saldo: neg.saldoAcumulado } : null;

  return { months, rows, totals, alerta, saldoInicial: saldoInicial || 0 };
}