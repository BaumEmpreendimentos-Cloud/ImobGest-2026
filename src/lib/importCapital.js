// Utilitários para importação de snapshots de capital (fluxo de caixa real) via planilha (CSV/XLSX)
import { parseCSV } from './importFornecedores';

export const FIELDS = [
  { key: 'data_referencia', label: 'Data de Referência', aliases: ['data', 'data_referencia', 'data_base', 'mes', 'competencia'], required: true },
  { key: 'saldo_conta', label: 'Saldo em Conta', aliases: ['saldo_conta', 'conta', 'saldo_conta_bancaria'], required: true },
  { key: 'saldo_renda_fixa', label: 'Saldo Renda Fixa', aliases: ['saldo_renda_fixa', 'renda_fixa', 'aplicacao_renda_fixa'], required: true },
  { key: 'saldo_renda_variavel', label: 'Saldo Renda Variável', aliases: ['saldo_renda_variavel', 'renda_variavel', 'aplicacao_renda_variavel'], required: true },
  { key: 'comentario', label: 'Comentário', aliases: ['comentario', 'obs', 'observacao', 'observacoes'] },
];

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

// Converte dd/mm/aaaa (ou yyyy-mm-dd, ou date) para YYYY-MM-DD
function parseData(v) {
  if (!v) return '';
  const s = String(v).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const d = new Date(s);
  if (!isNaN(d)) return d.toISOString().slice(0, 10);
  return '';
}

function parseNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/[^0-9.\-]/g, '');
  const n = Number(s);
  return isNaN(n) ? null : n;
}

export function validateRow(fieldRow) {
  const errors = [];
  const data = {};

  const dataRef = parseData(fieldRow.data_referencia);
  if (!dataRef) errors.push('Data de Referência inválida (use dd/mm/aaaa).');
  else data.data_referencia = dataRef;

  const conta = parseNum(fieldRow.saldo_conta);
  if (conta === null) errors.push('Saldo em Conta é obrigatório.');
  else data.saldo_conta = conta;

  const rf = parseNum(fieldRow.saldo_renda_fixa);
  if (rf === null) errors.push('Saldo Renda Fixa é obrigatório.');
  else data.saldo_renda_fixa = rf;

  const rv = parseNum(fieldRow.saldo_renda_variavel);
  if (rv === null) errors.push('Saldo Renda Variável é obrigatório.');
  else data.saldo_renda_variavel = rv;

  if (fieldRow.comentario) data.comentario = String(fieldRow.comentario).trim();

  return { data, errors };
}

export const TEMPLATE_HEADERS = FIELDS.map((f) => f.label);

export const TEMPLATE_EXAMPLE_ROWS = [
  ['01/01/2026', '250.000,00', '120.000,00', '80.000,00', 'Saldo de abertura do exercício'],
  ['01/02/2026', '265.000,00', '128.000,00', '76.500,00', 'Atualização mensal'],
];

export function buildTemplateCSV() {
  const delim = ';';
  const lines = [TEMPLATE_HEADERS.join(delim), ...TEMPLATE_EXAMPLE_ROWS.map((r) => r.join(delim))];
  return '\uFEFF' + lines.join('\n');
}

export { parseCSV };

export const XLSX_SCHEMA = {
  type: 'object',
  properties: {
    capitais: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          data_referencia: { type: 'string' },
          saldo_conta: { type: 'number' },
          saldo_renda_fixa: { type: 'number' },
          saldo_renda_variavel: { type: 'number' },
          comentario: { type: 'string' },
        },
      },
    },
  },
};