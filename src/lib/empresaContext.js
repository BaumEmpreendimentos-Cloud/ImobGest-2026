// Injetor automático de empresa_id: envolve create/bulkCreate das entidades de negócio
// para que todo registro fique vinculado à empresa do usuário logado.
import { base44 } from '@/api/base44Client';

const ENTITIES_EMPRESA = [
  'Empreendimento', 'Bloco', 'Unidade', 'Comprador', 'Fornecedor', 'Contrato',
  'Proposta', 'Parcela', 'LancamentoFinanceiro', 'ContratoFornecedor',
  'MedicaoObra', 'ItemNota', 'Evento', 'CronogramaObra',
  'FaseObra', 'DetalhamentoFase', 'CategoriaLancamento',
  'OrcamentoEtapa', 'OrcamentoInsumo',
  'LancamentoAluguel', 'TipoLancamentoAluguel'
];

let _ctx = { empresaId: null, role: null };

export function setEmpresaContext({ empresaId, role }) {
  _ctx = { empresaId: empresaId || null, role: role || null };
}

export function getEmpresaId() {
  return _ctx.empresaId;
}

export function getRole() {
  return _ctx.role;
}

export function withEmpresa(data = {}) {
  // Respeita empresa_id informado explicitamente (permite contornar contexto em cache)
  if (data.empresa_id) return data;
  if (!_ctx.empresaId && _ctx.role !== 'admin') {
    throw new Error('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar dados.');
  }
  return { ...data, empresa_id: _ctx.empresaId };
}

function wrap(name) {
  const e = base44.entities[name];
  if (!e || e.__empresaWrapped) return;
  if (typeof e.create === 'function') {
    const origCreate = e.create.bind(e);
    e.create = async (data) => origCreate(withEmpresa(data));
  }
  if (typeof e.bulkCreate === 'function') {
    const origBulk = e.bulkCreate.bind(e);
    e.bulkCreate = async (arr) => origBulk((arr || []).map(withEmpresa));
  }
  e.__empresaWrapped = true;
}

ENTITIES_EMPRESA.forEach(wrap);