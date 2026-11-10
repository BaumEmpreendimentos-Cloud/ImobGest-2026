export const titleCase = (s) => {
  if (!s) return '';
  return String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase();
};

export const formatCurrency = (value) => {
  if (value == null || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const formatNumber = (value) => {
  if (value == null || isNaN(value)) return '0';
  return new Intl.NumberFormat('pt-BR').format(value);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr.length === 10 ? dateStr + 'T00:00:00' : dateStr);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('pt-BR');
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const formatPercent = (value) => {
  if (value == null || isNaN(value)) return '0,00%';
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + '%';
};

export const statusColors = {
  disponivel: 'bg-green-100 text-green-700 border-green-200',
  reservado: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  vendido: 'bg-red-100 text-red-700 border-red-200',
  pendente: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  aprovada: 'bg-green-100 text-green-700 border-green-200',
  rejeitada: 'bg-red-100 text-red-700 border-red-200',
  convertida_contrato: 'bg-blue-100 text-blue-700 border-blue-200',
  paga: 'bg-green-100 text-green-700 border-green-200',
  atrasada: 'bg-red-100 text-red-700 border-red-200',
  atrasado: 'bg-red-100 text-red-700 border-red-200',
  cancelada: 'bg-slate-200 text-slate-500 border-slate-300 line-through',
  aguardando_assinatura: 'bg-amber-100 text-amber-700 border-amber-200',
  ativo: 'bg-green-100 text-green-700 border-green-200',
  rescindido: 'bg-red-100 text-red-700 border-red-200',
  quitado: 'bg-blue-100 text-blue-700 border-blue-200',
  pago: 'bg-green-100 text-green-700 border-green-200',
  concluido: 'bg-blue-100 text-blue-700 border-blue-200',
  cancelado: 'bg-red-100 text-red-700 border-red-200',
  planejamento: 'bg-gray-100 text-gray-700 border-gray-200',
  em_obra: 'bg-orange-100 text-orange-700 border-orange-200',
  pronto: 'bg-blue-100 text-blue-700 border-blue-200',
  entregue: 'bg-green-100 text-green-700 border-green-200',
  concluido_evt: 'bg-gray-100 text-gray-500 border-gray-200',
  baixa: 'bg-gray-100 text-gray-600 border-gray-200',
  media: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  alta: 'bg-red-100 text-red-700 border-red-200',
};

export const statusLabels = {
  disponivel: 'Disponível',
  reservado: 'Reservado',
  vendido: 'Vendido',
  pendente: 'Pendente',
  aprovada: 'Aprovada',
  rejeitada: 'Rejeitada',
  convertida_contrato: 'Convertida',
  paga: 'Paga',
  atrasada: 'Atrasada',
  atrasado: 'Atrasado',
  cancelada: 'Cancelada',
  aguardando_assinatura: 'Aguard. Assinatura',
  ativo: 'Ativo',
  rescindido: 'Rescindido',
  quitado: 'Quitado',
  pago: 'Pago',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  planejamento: 'Planejamento',
  em_obra: 'Em Obra',
  pronto: 'Pronto',
  entregue: 'Entregue',
  vencimento_parcela: 'Venc. Parcela',
  vencimento_contrato: 'Venc. Contrato',
  reuniao_obra: 'Reunião de Obra',
  vistoria: 'Vistoria',
  compromisso_fornecedor: 'Compromisso',
  outro: 'Outro',
  receita: 'Receita',
  despesa: 'Despesa',
  vertical: 'Vertical',
  loteamento: 'Loteamento',
  misto: 'Misto',
  apartamento: 'Apartamento',
  casa: 'Casa',
  sala: 'Sala',
  loja: 'Loja',
  lote: 'Lote',
  construcao: 'Construção',
  acabamento: 'Acabamento',
  eletrica: 'Elétrica',
  hidraulica: 'Hidráulica',
  fundacao: 'Fundação',
  estrutura: 'Estrutura',
  terraplenagem: 'Terraplenagem',
  vendas: 'Vendas',
  obra: 'Obra',
  material: 'Material',
  servico: 'Serviço',
  administrativo: 'Administrativo',
  marketing: 'Marketing',
  impostos: 'Impostos',
  mao_de_obra: 'Mão de Obra',
  corretagem: 'Corretagem',
  baixa_pri: 'Baixa',
  media_pri: 'Média',
  alta_pri: 'Alta',
  pix: 'Pix',
  cartao_credito: 'Cartão de Crédito',
  debito_conta: 'Débito em Conta',
  a_vista: 'À Vista',
  parcelado: 'Parcelado',
  frente: 'Frente',
  fundos: 'Fundos',
  lateral: 'Lateral',
  inativo: 'Inativo',
};