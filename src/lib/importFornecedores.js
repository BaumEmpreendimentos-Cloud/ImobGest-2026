// Utilitários para importação de fornecedores via planilha (CSV/XLSX)

export const FIELDS = [
  { key: 'nome', label: 'Nome / Razão Social', aliases: ['nome', 'razao_social', 'razao'], required: true },
  { key: 'cnpj', label: 'CNPJ', aliases: ['cnpj', 'cpf_cnpj', 'documento'], required: false },
  { key: 'categoria_servico', label: 'Categoria', aliases: ['categoria', 'categoria_servico', 'servico'] },
  { key: 'telefone', label: 'Telefone', aliases: ['telefone', 'tel', 'fone'] },
  { key: 'email', label: 'E-mail', aliases: ['email', 'e_mail', 'mail'] },
  { key: 'endereco', label: 'Endereço', aliases: ['endereco', 'logradouro'] },
  { key: 'cidade', label: 'Cidade', aliases: ['cidade'] },
  { key: 'estado', label: 'Estado', aliases: ['estado', 'uf'] },
  { key: 'contato_responsavel', label: 'Responsável de Contato', aliases: ['contato_responsavel', 'responsavel', 'contato'] },
];

const CATEGORIAS = {
  construcao: ['construcao', 'constru', 'obras'],
  acabamento: ['acabamento', 'acab'],
  eletrica: ['eletrica', 'ele', 'eletricista'],
  hidraulica: ['hidraulica', 'hidro', 'encanamento'],
  fundacao: ['fundacao', 'fundacoes'],
  estrutura: ['estrutura'],
  terraplenagem: ['terraplenagem', 'terraplen', 'movimentacao_terra'],
  corretagem: ['corretagem', 'corretor', 'imobiliaria'],
  outros: ['outros', 'outro'],
};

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

function mapCategoria(v) {
  if (!v) return 'outros';
  const n = normalizeKey(v);
  const found = Object.entries(CATEGORIAS).find(([, aliases]) => aliases.includes(n));
  return found ? found[0] : undefined;
}

function soDigitos(s) {
  return String(s || '').replace(/\D/g, '');
}

// Valida uma linha mapeada. Retorna { data, errors }
export function validateRow(fieldRow, lookups) {
  const errors = [];
  const data = {};

  const nome = String(fieldRow.nome || '').trim();
  if (!nome) errors.push('Nome/Razão Social é obrigatório.');
  else data.nome = nome;

  const cnpj = soDigitos(fieldRow.cnpj);
  if (cnpj) {
    if (cnpj.length !== 14 && cnpj.length !== 11) errors.push('CNPJ/CPF deve ter 14 ou 11 dígitos.');
    else data.cnpj = cnpj;
  }

  const cat = mapCategoria(fieldRow.categoria_servico);
  if (cat === undefined) errors.push('Categoria inválida (use: Construção, Acabamento, Elétrica, Hidráulica, Fundação, Estrutura, Terraplenagem, Corretagem, Outros).');
  else data.categoria_servico = cat;

  if (fieldRow.telefone) data.telefone = String(fieldRow.telefone).trim();
  if (fieldRow.email) {
    const email = String(fieldRow.email).trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('E-mail inválido.');
    else data.email = email;
  }
  if (fieldRow.endereco) data.endereco = String(fieldRow.endereco).trim();
  if (fieldRow.cidade) data.cidade = String(fieldRow.cidade).trim();
  if (fieldRow.estado) data.estado = String(fieldRow.estado).trim().toUpperCase();
  if (fieldRow.contato_responsavel) data.contato_responsavel = String(fieldRow.contato_responsavel).trim();

  return { data, errors };
}

// Parser CSV simples (detecta ; ou ,) com suporte a aspas
export function parseCSV(text) {
  const headerLine = (text.split('\n')[0] || '');
  const delim = headerLine.includes(';') ? ';' : ',';
  const rows = [];
  let cur = '';
  let row = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      rows.push(row); row = [];
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''));
}

export const TEMPLATE_HEADERS = FIELDS.map((f) => f.label);

export const TEMPLATE_EXAMPLE_ROWS = [
  ['Construtora Alvorada Ltda', '12.345.678/0001-90', 'Construção', '(11) 3333-4444', 'contato@alvorada.com.br', 'Rua das Palmeiras, 120', 'São Paulo', 'SP', 'Carlos Souza'],
  ['Elétrica & Cia', '98.765.432/0001-10', 'Elétrica', '(21) 2222-3333', 'vendas@eletrica.com', 'Av. Brasil, 500', 'Rio de Janeiro', 'RJ', 'Ana Lima'],
  ['Marmoraria Pedra Forte', '55.444.333/0001-22', 'Acabamento', '(31) 4444-5555', '', 'Rua dos Minérios, 10', 'Belo Horizonte', 'MG', ''],
];

export function buildTemplateCSV() {
  const delim = ';';
  const lines = [TEMPLATE_HEADERS.join(delim), ...TEMPLATE_EXAMPLE_ROWS.map((r) => r.join(delim))];
  return '\uFEFF' + lines.join('\n');
}

export const XLSX_SCHEMA = {
  type: 'object',
  properties: {
    fornecedores: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string' },
          cnpj: { type: 'string' },
          categoria_servico: { type: 'string' },
          telefone: { type: 'string' },
          email: { type: 'string' },
          endereco: { type: 'string' },
          cidade: { type: 'string' },
          estado: { type: 'string' },
          contato_responsavel: { type: 'string' },
        },
      },
    },
  },
};