// Cálculo dos acumulados de índices monetários (12 e 6 meses, compostos).
export function acumular(valores) {
  if (!valores || valores.length === 0) return 0;
  const fator = valores.reduce((acc, v) => acc * (1 + (Number(v) || 0) / 100), 1);
  return (fator - 1) * 100;
}

const normalizarMes = (m) => (m || '').replace('/', '-');

/**
 * Recebe registros de IndiceMonetario e devolve, para cada índice/mês,
 * o acumulado dos últimos 12 e 6 meses lançados (incluindo o próprio mês).
 * Chave: `${nome}|${YYYY-MM}`
 */
export function calcularAcumulados(items = []) {
  const porIndice = {};
  items.forEach((i) => {
    const mes = normalizarMes(i.mes_referencia);
    if (!i.nome || !/^\d{4}-\d{2}$/.test(mes)) return;
    if (!porIndice[i.nome]) porIndice[i.nome] = {};
    porIndice[i.nome][mes] = Number(i.valor) || 0;
  });

  const mapa = {};
  Object.entries(porIndice).forEach(([nome, meses]) => {
    const ordenados = Object.keys(meses).sort();
    ordenados.forEach((mes, idx) => {
      const janela12 = ordenados.slice(Math.max(0, idx - 11), idx + 1).map((m) => meses[m]);
      const janela6 = ordenados.slice(Math.max(0, idx - 5), idx + 1).map((m) => meses[m]);
      mapa[`${nome}|${mes}`] = {
        ac12: acumular(janela12),
        ac6: acumular(janela6),
        qtd12: janela12.length,
        qtd6: janela6.length,
      };
    });
  });
  return mapa;
}

export function acumuladoNoMes(items, nome, mesReferencia, valorDoMes) {
  const mes = normalizarMes(mesReferencia);
  const base = (items || [])
    .filter((i) => i.nome === nome)
    .map((i) => {
      const m = normalizarMes(i.mes_referencia);
      return { nome, mes_referencia: m, valor: m === mes ? Number(valorDoMes) || 0 : Number(i.valor) || 0 };
    });
  if (mes && !base.some((i) => i.mes_referencia === mes)) {
    base.push({ nome, mes_referencia: mes, valor: Number(valorDoMes) || 0 });
  }
  const mapa = calcularAcumulados(base);
  return mapa[`${nome}|${mes}`] || { ac12: 0, ac6: 0, qtd12: 0, qtd6: 0 };
}