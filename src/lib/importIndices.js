// Utilitários para importação de índices monetários via planilha (CSV/XLSX)
import { parseCSV } from './importFornecedores';

export const FIELDS = [
  { key: 'nome', label: 'Índice', aliases: ['indice', 'nome', 'tipo'], required: true },
  { key: 'data', label: 'Data', aliases: ['data', 'data_referencia', 'data_base', 'mes'], required: true },
  { key: 'valor', label: 'Variação Mensal (%)', aliases: ['valor', 'variacao', 'variacao_mensal', 'variacao_percentual'], required: true },
  { key: 'valor_acumulado', label: 'Valor Acumulado (%)', aliases: ['valor_acumulado', 'acumulado', 'acumulado_base_100'] },
  { key: 'descricao', label: 'Descrição', aliases: ['descricao', 'obs', 'observacao'] },
];

const INDICES_VALIDOS = { incc: 'INCC', ipca: 'IPCA', cdi: 'CDI' };

function normalizeKey(s) {
  if (s === null || s === undefined) return '';
  return String(s).trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

const ALIAS_MAP = (() => {
  const m = {};
  FIELDS.forEach((f) => {
    [f.key, f.label, ...f.aliases].forEach((a) => { m[normalizeKey(a)] = f.key; });
  });
  return m;
})();

export function mapRawRow(rawRow) {
  const out = {};
  Object.entries(rawRow || {}).forEach(([k, v]) => {
    const field = ALIAS_MAP[normalizeKey(k)];
    if (field && out[field] === undefined) out[field] = v;
  });
  return out;
}

function mapIndice(v) {
  if (!v) return undefined;
  const n = normalizeKey(v);
  return INDICES_VALIDOS[n] || undefined;
}

// Converte a data informada (1º dia útil do mês) em mês de referência (YYYY-MM)
function parseDataToMesRef(v) {
  if (!v) return '';
  const s = String(v).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}`;
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}`;
  m = s.match(/^(\d{4})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}`;
  const d = new Date(s);
  if (!isNaN(d)) return d.toISOString().slice(0, 7);
  return '';
}

function parseNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().replace(',', '.').replace(/[^0-9.\-]/g, '');
  const n = Number(s);
  return isNaN(n) ? null : n;
}

// Valida uma linha mapeada. Retorna { data, errors }
export function validateRow(fieldRow) {
  const errors = [];
  const data = {};

  const indice = mapIndice(fieldRow.nome);
  if (!indice) errors.push('Índice inválido (use: INCC, IPCA ou CDI).');
  else data.nome = indice;

  const mesRef = parseDataToMesRef(fieldRow.data);
  if (!mesRef) errors.push('Data inválida (use dd/mm/aaaa, ex.: 01/04/2026).');
  else data.mes_referencia = mesRef;

  const valor = parseNum(fieldRow.valor);
  if (valor === null) errors.push('Variação Mensal (%) é obrigatória.');
  else data.valor = valor;

  const acum = parseNum(fieldRow.valor_acumulado);
  if (acum !== null) data.valor_acumulado = acum;

  if (fieldRow.descricao) data.descricao = String(fieldRow.descricao).trim();

  return { data, errors };
}

export const TEMPLATE_HEADERS = FIELDS.map((f) => f.label);

export const TEMPLATE_EXAMPLE_ROWS = [
  ['INCC', '01/04/2026', '0,52', '100,52', 'Variação INCC – abril/2026'],
  ['IPCA', '01/04/2026', '0,38', '100,38', 'Variação IPCA – abril/2026'],
  ['CDI', '01/04/2026', '0,95', '100,95', 'Variação CDI – abril/2026'],
];

export function buildTemplateCSV() {
  const delim = ';';
  const lines = [TEMPLATE_HEADERS.join(delim), ...TEMPLATE_EXAMPLE_ROWS.map((r) => r.join(delim))];
  return '\uFEFF' + lines.join('\n');
}

export const XLSX_SCHEMA = {
  type: 'object',
  properties: {
    indices: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string' },
          data: { type: 'string' },
          valor: { type: 'number' },
          valor_acumulado: { type: 'number' },
          descricao: { type: 'string' },
        },
      },
    },
  },
};

export { parseCSV };