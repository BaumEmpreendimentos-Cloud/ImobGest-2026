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

export function monthLabel(key) {
  if (!key) return '-';
  const [y, m] = key.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${nomes[Number(m) - 1] || ''}/${String(y).slice(2)}`;
}

// Valor de liquidez (saldo em conta + renda fixa + renda variável) por pessoa,
// obtido a partir dos dados lançados na Gestão de Capital.
export function liquidezPessoa(capital, pessoa) {
  if (!capital) return 0;
  const sufix = pessoa === 'fisica' ? '_pf' : '_pj';
  const conta = Number(capital[`saldo_conta${sufix}`] || 0);
  const rendaFixa = Number(capital[`saldo_renda_fixa${sufix}`] || 0);
  const rendaVariavel = Number(capital[`saldo_renda_variavel${sufix}`] || 0);
  return conta + rendaFixa + rendaVariavel;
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