// Helpers para o módulo de Gestão Patrimonial

export function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function nextMonthKey(key) {
  if (!key) return null;
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m, 1); // m já é 1-12; new Date(y, m, 1) = próximo mês
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function prevMonthKey(key) {
  if (!key) return null;
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1); // m-2 -> mês anterior
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key) {
  if (!key) return '-';
  const [y, m] = key.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${nomes[Number(m) - 1] || ''}/${String(y).slice(2)}`;
}

// Gera os últimos `count` meses terminando em `endKey` (inclusive).
export function monthRange(count, endKey = currentMonthKey()) {
  const months = [];
  let [y, m] = endKey.split('-').map(Number);
  for (let i = 0; i < count; i++) {
    months.unshift(`${y}-${String(m).padStart(2, '0')}`);
    m -= 1;
    if (m < 1) { m = 12; y -= 1; }
  }
  return months;
}

// Valor de liquidez (saldo em conta + renda fixa + renda variável) por pessoa,
// obtido a partir dos dados lançados na Gestão de Capital.
// Quando o capital NÃO está detalhado por pessoa, o total é atribuído à PJ (empresa).
export function liquidezPessoa(capital, pessoa) {
  if (!capital) return 0;
  if (capital.detalhado_pessoa) {
    const sufix = pessoa === 'fisica' ? '_pf' : '_pj';
    return Number(capital[`saldo_conta${sufix}`] || 0)
         + Number(capital[`saldo_renda_fixa${sufix}`] || 0)
         + Number(capital[`saldo_renda_variavel${sufix}`] || 0);
  }
  // Não detalhado: total atribuído à Pessoa Jurídica (empresa); PF = 0
  if (pessoa !== 'juridica') return 0;
  return Number(capital.saldo_conta || 0)
       + Number(capital.saldo_renda_fixa || 0)
       + Number(capital.saldo_renda_variavel || 0);
}

// Gera todos os meses entre startKey e endKey (inclusive).
export function monthRangeBetween(startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return [];
  const months = [];
  let [y, m] = startKey.split('-').map(Number);
  const [ey, em] = endKey.split('-').map(Number);
  while (y < ey || (y === ey && m <= em)) {
    months.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return months;
}

// Resolve o valor líquido de um bem em um mês específico a partir do histórico.
// Retorna null quando o bem ainda não existia ou já havia sido vendido.
export function valorBemNoMes(bem, historicos, mesKey) {
  if (!bem) return null;
  // Bem vendido: só apresenta até o mês da venda
  if (bem.vendido && bem.mes_venda && mesKey > bem.mes_venda) return null;
  // Procura histórico no mês ou no mais próximo anterior ao mês consultado;
  // se não houver, propaga o valor atual do bem retroativamente.
  const histDoBem = (historicos || [])
    .filter((h) => h.bem_id === bem.id && (h.mes_referencia || '') <= mesKey)
    .sort((a, b) => (b.mes_referencia || '').localeCompare(a.mes_referencia || ''));
  const h = histDoBem[0];
  if (h) return h.valor_liquido || 0;
  return bem.valor_liquido || 0;
}

// Define se o bem deve aparecer na lista de bens ativos na tela.
// Bens vendidos saem da tela após o mês da venda.
export function bemAtivoNaTela(bem, mesAtual = currentMonthKey()) {
  if (!bem) return false;
  if (bem.ativo === false) return false;
  if (bem.vendido && bem.mes_venda && bem.mes_venda < mesAtual) return false;
  return true;
}

export const TIPO_LABELS = {
  movel: 'Móvel',
  imovel: 'Imóvel',
  liquidez: 'Liquidez',
};

export const PESSOA_LABELS = {
  fisica: 'Pessoa Física',
  juridica: 'Pessoa Jurídica',
};