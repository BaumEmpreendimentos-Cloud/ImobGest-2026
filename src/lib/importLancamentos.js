// Utilitários para importação de lançamentos financeiros via planilha (CSV/XLSX)

export const FIELDS = [
  { key: 'tipo', label: 'Tipo', aliases: ['tipo', 'tipo_lancamento'], required: true },
  { key: 'categoria', label: 'Categoria', aliases: ['categoria'] },
  { key: 'descricao', label: 'Descrição', aliases: ['descricao', 'descricao_lancamento', 'historico'], required: true },
  { key: 'valor', label: 'Valor', aliases: ['valor', 'valor_total', 'valor_lancamento'], required: true },
  { key: 'data_vencimento', label: 'Data Vencimento', aliases: ['data_vencimento', 'vencimento', 'data_venc'] },
  { key: 'data_pagamento', label: 'Data Pagamento', aliases: ['data_pagamento', 'pagamento'] },
  { key: 'data_prevista_pagamento', label: 'Data Prevista Pagamento', aliases: ['data_prevista_pagamento', 'data_prevista'] },
  { key: 'empreendimento', label: 'Empreendimento', aliases: ['empreendimento', 'obra', 'empreendimento_nome'] },
  { key: 'fornecedor', label: 'Fornecedor', aliases: ['fornecedor', 'fornecedor_nome'] },
  { key: 'comprador', label: 'Comprador', aliases: ['comprador', 'comprador_nome'] },
  { key: 'fase_obra', label: 'Fase Obra (nome)', aliases: ['fase_obra', 'fase', 'fase_obra_nome', 'nome_fase', 'codigo_fase'] },
  { key: 'detalhamento', label: 'Detalhamento', aliases: ['detalhamento', 'detalhamento_fase', 'subfase'] },
  { key: 'condicao_pagamento', label: 'Condição Pagamento', aliases: ['condicao_pagamento', 'condicao'] },
  { key: 'parcela_numero', label: 'Parcela Nº', aliases: ['parcela_numero', 'numero_parcela'] },
  { key: 'parcela_total', label: 'Total Parcelas', aliases: ['parcela_total', 'total_parcelas'] },
  { key: 'numero_nota', label: 'Número Nota', aliases: ['numero_nota', 'nota', 'numero_nota_fiscal', 'nota_fiscal'] },
  { key: 'conta_origem', label: 'Conta/Origem', aliases: ['conta_origem', 'conta', 'origem'] },
  { key: 'recorrente', label: 'Recorrente', aliases: ['recorrente'] },
  { key: 'frequencia_recorrencia', label: 'Frequência', aliases: ['frequencia_recorrencia', 'frequencia'] },
  { key: 'status', label: 'Status', aliases: ['status'] },
];

const CATEGORIAS = ['vendas', 'obra', 'material', 'servico', 'mao_de_obra', 'administrativo', 'marketing', 'impostos', 'outros'];
const CONTAS = ['caixa', 'banco', 'carteira', 'outros'];
const FREQS = ['mensal', 'quinzenal', 'semanal', 'anual'];

export function normalizeKey(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .trim()
    .toLowerCase()
    .normalize('NFD')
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

// Mapeia um objeto com chaves arbitrárias (cabeçalhos da planilha) para chaves de campo
export function mapRawRow(rawRow) {
  const out = {};
  Object.entries(rawRow || {}).forEach(([k, v]) => {
    const field = ALIAS_MAP[normalizeKey(k)];
    if (field && out[field] === undefined) out[field] = v;
  });
  return out;
}

export function parseBRNumber(s) {
  if (s === undefined || s === null || String(s).trim() === '') return null;
  let str = String(s).replace(/R\$/gi, '').replace(/\s/g, '');
  if (str.includes(',')) str = str.replace(/\./g, '').replace(',', '.');
  const n = Number(str);
  return isNaN(n) ? null : n;
}

export function parseDateBR(s) {
  if (!s) return null;
  const str = String(s).trim();
  let m = str.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = '20' + y;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const [, y, mo, d] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return undefined; // presente mas inválido
}

function mapTipo(v) {
  if (!v) return null;
  const n = normalizeKey(v);
  if (['receita', 'receitas', 'entrada', 'credito'].includes(n)) return 'receita';
  if (['despesa', 'despesas', 'saida', 'debito'].includes(n)) return 'despesa';
  return undefined;
}
function mapStatus(v) {
  if (!v) return 'pendente';
  const n = normalizeKey(v);
  if (['pago', 'pagos', 'baixado', 'baixada', 'quitado', 'paga'].includes(n)) return 'pago';
  if (['pendente', 'pendentes', 'aberto', 'em_aberto'].includes(n)) return 'pendente';
  return undefined;
}
function mapCondicao(v) {
  if (!v) return 'a_vista';
  const n = normalizeKey(v);
  if (['a_vista', 'avista'].includes(n)) return 'a_vista';
  if (['parcelado', 'parcelada', 'parcelados'].includes(n)) return 'parcelado';
  return undefined;
}
function mapConta(v) {
  if (!v) return null;
  const n = normalizeKey(v);
  return CONTAS.includes(n) ? n : undefined;
}
function mapFreq(v) {
  if (!v) return null;
  const n = normalizeKey(v);
  return FREQS.includes(n) ? n : undefined;
}
function mapBool(v) {
  if (!v) return false;
  return ['sim', 's', 'true', 'verdadeiro', '1', 'x'].includes(normalizeKey(v));
}
function mapCategoria(v) {
  if (!v) return null;
  const n = normalizeKey(v);
  return CATEGORIAS.includes(n) ? n : undefined;
}

// Valida uma linha já mapeada para campos. Retorna { data, errors }
export function validateRow(fieldRow, lookups) {
  const errors = [];
  const data = {};

  const tipo = mapTipo(fieldRow.tipo);
  if (!tipo) errors.push('Tipo inválido (use Receita ou Despesa).'); else data.tipo = tipo;

  if (fieldRow.categoria) {
    const cat = mapCategoria(fieldRow.categoria);
    if (!cat) errors.push('Categoria inválida.'); else data.categoria = cat;
  } else data.categoria = 'outros';

  const desc = String(fieldRow.descricao || '').trim();
  if (!desc) errors.push('Descrição é obrigatória.'); else data.descricao = desc;

  const valor = parseBRNumber(fieldRow.valor);
  if (valor === null) errors.push('Valor inválido ou ausente.');
  else if (valor <= 0) errors.push('Valor deve ser maior que zero.');
  else data.valor = Math.round(valor * 100) / 100;

  const status = mapStatus(fieldRow.status);
  if (status === undefined) errors.push('Status inválido (use Pago ou Pendente).'); else data.status = status;

  ['data_vencimento', 'data_pagamento', 'data_prevista_pagamento'].forEach((k) => {
    if (fieldRow[k]) {
      const d = parseDateBR(fieldRow[k]);
      if (d === undefined) errors.push(`${k.replace(/_/g, ' ')} inválida (use DD/MM/AAAA).`);
      else if (d) data[k] = d;
    }
  });

  if (fieldRow.empreendimento) {
    const emp = (lookups.empreendimentos || []).find((e) => normalizeKey(e.nome) === normalizeKey(fieldRow.empreendimento));
    if (!emp) errors.push(`Empreendimento "${fieldRow.empreendimento}" não encontrado.`);
    else {
      data.empreendimento_id = emp.id;
      if (emp.empresa_id) data.empresa_id = emp.empresa_id;
    }
  }
  if (fieldRow.fornecedor) {
    const f = (lookups.fornecedores || []).find((x) => normalizeKey(x.nome) === normalizeKey(fieldRow.fornecedor));
    if (f) data.fornecedor_id = f.id;
  }
  if (fieldRow.comprador) {
    const c = (lookups.compradores || []).find((x) => normalizeKey(x.nome) === normalizeKey(fieldRow.comprador));
    if (c) data.comprador_id = c.id;
  }
  if (fieldRow.fase_obra) {
    const val = String(fieldRow.fase_obra).trim();
    const f = (lookups.fases || []).find((x) => normalizeKey(x.nome) === normalizeKey(val) || String(x.codigo) === val);
    if (f) { data.fase_obra_id = f.id; data.fase_obra_nome = `${f.codigo} - ${f.nome}`; }
    else errors.push(`Fase de obra "${val}" não encontrada (use o nome da fase).`);
  }
  if (fieldRow.detalhamento) {
    const detNome = String(fieldRow.detalhamento).trim();
    const dets = lookups.detalhamentos || [];
    let d = data.fase_obra_id ? dets.find((x) => x.fase_obra_id === data.fase_obra_id && normalizeKey(x.nome) === normalizeKey(detNome)) : null;
    if (!d) d = dets.find((x) => normalizeKey(x.nome) === normalizeKey(detNome));
    if (d) { data.detalhamento_id = d.id; data.detalhamento_nome = d.nome; }
    else errors.push(`Detalhamento "${detNome}" não encontrado.`);
  }

  if (fieldRow.condicao_pagamento) {
    const c = mapCondicao(fieldRow.condicao_pagamento);
    if (c === undefined) errors.push('Condição de pagamento inválida.'); else data.condicao_pagamento = c;
  } else data.condicao_pagamento = 'a_vista';

  if (fieldRow.parcela_numero) data.parcela_numero = Number(fieldRow.parcela_numero) || undefined;
  if (fieldRow.parcela_total) data.parcela_total = Number(fieldRow.parcela_total) || undefined;
  if (fieldRow.numero_nota) data.numero_nota = String(fieldRow.numero_nota).trim();

  if (fieldRow.conta_origem) {
    const co = mapConta(fieldRow.conta_origem);
    if (co === undefined) errors.push('Conta/origem inválida.'); else data.conta_origem = co;
  }

  data.recorrente = mapBool(fieldRow.recorrente);
  if (fieldRow.frequencia_recorrencia) {
    const fr = mapFreq(fieldRow.frequencia_recorrencia);
    if (fr === undefined) errors.push('Frequência inválida.'); else data.frequencia_recorrencia = fr;
  }
  if (data.recorrente && !data.frequencia_recorrencia) data.frequencia_recorrencia = 'mensal';
  if (!data.condicao_pagamento) data.condicao_pagamento = 'a_vista';
  if (!data.categoria) data.categoria = 'outros';
  if (!data.status) data.status = 'pendente';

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
  ['Despesa', 'Obra', 'Pagamento fundação', '50000', '15/01/2026', '', '', 'Residencial Aurora', 'Construtora XYZ', '', 'Fundação', 'PROJEÇÕES 3D', 'Parcelado', '1', '10', '12345', 'Caixa', 'Não', '', 'Pendente'],
  ['Despesa', 'Material', 'Compra de cimento', '5000', '20/01/2026', '', '', 'Residencial Aurora', '', '', 'Estrutura', 'ABERTURAS ALUMINIO', 'À Vista', '', '', '', 'Caixa', 'Não', '', 'Pago'],
  ['Receita', 'Vendas', 'Entrada unidade 101', '30000', '05/02/2026', '', '', 'Residencial Aurora', '', 'João Silva', '', '', 'À Vista', '', '', '', 'Caixa', 'Não', '', 'Pago'],
  ['Despesa', 'Administrativo', 'Aluguel escritório', '2000', '10/01/2026', '', '', 'Residencial Aurora', '', '', '', '', 'À Vista', '', '', '', 'Caixa', 'Sim', 'Mensal', 'Pendente'],
];

export function buildTemplateCSV() {
  const delim = ';';
  const lines = [TEMPLATE_HEADERS.join(delim), ...TEMPLATE_EXAMPLE_ROWS.map((r) => r.join(delim))];
  return '\uFEFF' + lines.join('\n');
}

export const XLSX_SCHEMA = {
  type: 'object',
  properties: {
    lancamentos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tipo: { type: 'string' }, categoria: { type: 'string' }, descricao: { type: 'string' },
          valor: { type: 'number' }, data_vencimento: { type: 'string' }, data_pagamento: { type: 'string' },
          data_prevista_pagamento: { type: 'string' }, empreendimento: { type: 'string' },
          fornecedor: { type: 'string' }, comprador: { type: 'string' }, fase_obra: { type: 'string' },
          detalhamento: { type: 'string' },
          condicao_pagamento: { type: 'string' }, parcela_numero: { type: 'number' },
          parcela_total: { type: 'number' }, numero_nota: { type: 'string' },
          conta_origem: { type: 'string' }, recorrente: { type: 'string' },
          frequencia_recorrencia: { type: 'string' }, status: { type: 'string' },
        },
      },
    },
  },
};