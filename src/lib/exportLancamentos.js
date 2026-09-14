import { formatDate, statusLabels } from '@/lib/format';

export function exportLancamentosCSV(lancamentos, resolvers) {
  const { empName, fornName, categoriaDisplay, insumoName, faseName, derivedStatus, contas } = resolvers;

  const headers = [
    'Descrição', 'Tipo', 'Nota Fiscal', 'Fornecedor', 'Projeto', 'Categoria',
    'Insumo', 'Etapa da Obra', 'Vencimento', 'Pagamento', 'Valor', 'Status',
    'Conta/Origem', 'Quantidade', 'Valor Unitário'
  ];

  const rows = lancamentos.map(l => [
    l.descricao || '',
    l.tipo === 'receita' ? 'Receita' : 'Despesa',
    l.numero_nota || '',
    fornName(l.fornecedor_id),
    empName(l.empreendimento_id),
    categoriaDisplay(l),
    insumoName(l) || '',
    faseName(l) || '',
    formatDate(l.data_vencimento),
    formatDate(l.data_pagamento),
    (l.valor || 0).toFixed(2).replace('.', ','),
    statusLabels[derivedStatus(l)] || derivedStatus(l),
    l.conta_origem ? (contas[l.conta_origem] || l.conta_origem) : '',
    l.quantidade != null ? String(l.quantidade).replace('.', ',') : '',
    l.valor_unitario != null ? l.valor_unitario.toFixed(2).replace('.', ',') : ''
  ]);

  const escapeCell = (cell) => {
    const str = String(cell ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csv = [headers.join(';'), ...rows.map(r => r.map(escapeCell).join(';'))].join('\r\n');
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateStr = new Date().toISOString().slice(0, 10);
  const empLabel = resolvers.currentEmpLabel ? `_${resolvers.currentEmpLabel()}` : '';
  link.download = `lancamentos${empLabel}_${dateStr}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}