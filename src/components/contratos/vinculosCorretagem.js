import { base44 } from '@/api/base44Client';

export default async function vinculosCorretagem(empresaId) {
  const { items: insumos } = await base44.entities.DetalhamentoFase.filter({
    nome: { $regex: '^\\s*[Cc][Oo][Rr][Rr][Ee][Tt][Aa][Gg][Ee][Mm]\\s*$' },
    ativo: { $ne: false },
    $or: [{ empresa_id: empresaId }, { empresa_id: null }],
  }, { limit: 100 });
  const faseIds = [...new Set(insumos.map(d => d.fase_obra_id).filter(Boolean))];
  const { items: fases } = faseIds.length
    ? await base44.entities.FaseObra.filter({
      id: { $in: faseIds }, ativa: { $ne: false },
      $or: [{ empresa_id: empresaId }, { empresa_id: null }],
    }, { limit: 100 })
    : { items: [] };
  const validos = insumos.filter(d => fases.some(f => f.id === d.fase_obra_id));
  const daEmpresa = validos.filter(d => d.empresa_id === empresaId);
  const candidatos = daEmpresa.length ? daEmpresa : validos.filter(d => !d.empresa_id);
  if (!candidatos.length) {
    throw new Error('Cadastre ou ative o insumo Corretagem e sua etapa da obra na empresa antes de salvar a comissão.');
  }
  if (candidatos.length > 1) {
    throw new Error('Há mais de um insumo Corretagem ativo na empresa. Defina um único cadastro para o lançamento automático.');
  }
  const insumo = candidatos[0];
  const fase = fases.find(f => f.id === insumo.fase_obra_id);
  return {
    detalhamento_id: insumo.id,
    detalhamento_nome: insumo.nome,
    fase_obra_id: fase.id,
    fase_obra_nome: `${fase.codigo} - ${fase.nome}`,
    categoria: fase.categoria || 'corretagem',
  };
}