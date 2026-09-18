// Identificador sentinel usado como empreendimento_id para lançamentos de estoque de materiais
export const ESTOQUE_ID = 'estoque';
export const ESTOQUE_LABEL = 'Estoque';
export const ESTOQUE_OPTION = { value: 'estoque', label: 'Estoque' };

// Retorna o nome de exibição de um empreendimento, tratando o estoque
export function empDisplayName(id, empreendimentos) {
  if (id === ESTOQUE_ID) return ESTOQUE_LABEL;
  return empreendimentos?.find(e => e.id === id)?.nome || '';
}