import { base44 } from '@/api/base44Client';

/**
 * Encontra o lançamento irmão de uma transferência (o par origem/destino).
 * Prioriza o vínculo via transferencia_id; faz fallback por correspondência
 * de campos para transferências antigas criadas antes do vínculo existir.
 */
export async function findSiblingTransfer(lancamento) {
  if (lancamento.transferencia_id) {
    try {
      const siblings = await base44.entities.LancamentoFinanceiro.filter({ transferencia_id: lancamento.transferencia_id });
      return (siblings || []).find(l => l.id !== lancamento.id) || null;
    } catch (e) {
      console.error('Erro ao buscar irmão por transferencia_id:', e);
    }
  }
  try {
    const candidates = await base44.entities.LancamentoFinanceiro.filter({
      categoria: 'transferencia',
      detalhamento_id: lancamento.detalhamento_id || '',
    });
    return (candidates || []).find(l =>
      l.id !== lancamento.id &&
      l.tipo !== lancamento.tipo &&
      l.data_vencimento === lancamento.data_vencimento &&
      Number(l.valor) === Number(lancamento.valor)
    ) || null;
  } catch (e) {
    console.error('Erro ao buscar irmão (fallback):', e);
    return null;
  }
}

/**
 * Exclui uma transferência e seu lançamento irmão (origem e destino).
 */
export async function deleteTransferencia(lancamento) {
  const sibling = await findSiblingTransfer(lancamento);
  const ids = [lancamento.id];
  if (sibling) ids.push(sibling.id);
  await base44.entities.LancamentoFinanceiro.deleteMany({ id: { $in: ids } });
  return { deletedIds: ids, sibling };
}