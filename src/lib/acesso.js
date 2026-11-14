// Controle de acesso multi-empresa: perfis hierárquicos + páginas liberadas

const TODAS_AS_PAGINAS = [
  '/', '/dashboard', '/empreendimentos', '/novo-empreendimento', '/empreendimentos/:id',
  '/empreendimentos/:id/aluguel',
  '/estoque', '/estoque-materiais', '/propostas', '/contratos', '/contratos/:id/extrato',
  '/parcelas', '/compradores', '/financeiro', '/fluxo-caixa', '/gestao-capital', '/gestao-patrimonial', '/importar-lancamentos', '/importar-notas',
  '/importacoes', '/importar-capital', '/notas-fiscais',
  '/fases-obra', '/orcamento-projeto', '/relatorios', '/custos-materiais/:empreendimentoId', '/relatorio-custos', '/controles-auxiliares/:empreendimentoId',
  '/fornecedores', '/importar-fornecedores', '/indices', '/agenda', '/canais',
  '/empresas', '/usuarios', '/limpeza-dados', '/assinatura',
  '/gestao-assinaturas', '/completar-cadastro', '/materiais', '/comunicacao', '/arquivos-projeto', '/diario'
];

// gestor (admin da empresa): tudo, exceto gestão de Empresas (reservado ao suporte)
const PAGES_GESTOR = TODAS_AS_PAGINAS.filter((p) => p !== '/empresas' && p !== '/limpeza-dados' && p !== '/gestao-assinaturas');

const PAGES_USUARIO = [
  '/', '/dashboard', '/empreendimentos', '/empreendimentos/:id', '/empreendimentos/:id/aluguel', '/estoque', '/estoque-materiais',
  '/propostas', '/contratos', '/contratos/:id/extrato', '/parcelas',
  '/compradores', '/financeiro', '/fluxo-caixa', '/importar-lancamentos', '/importar-notas', '/fases-obra',
  '/relatorios', '/custos-materiais/:empreendimentoId', '/relatorio-custos', '/orcamento-projeto', '/controles-auxiliares/:empreendimentoId',
  '/fornecedores', '/importar-fornecedores', '/importacoes', '/notas-fiscais', '/indices', '/agenda', '/materiais', '/comunicacao', '/arquivos-projeto', '/diario'
];

// corretor: núcleo comercial
const PAGES_CORRETOR = [
  '/', '/dashboard', '/estoque', '/propostas', '/contratos', '/contratos/:id/extrato', '/compradores', '/comunicacao'
];

const PAGES_FINANCEIRO = [
  '/', '/dashboard', '/financeiro', '/fluxo-caixa', '/importar-lancamentos', '/parcelas', '/indices', '/relatorios',
  '/fornecedores', '/importar-fornecedores', '/importacoes', '/notas-fiscais', '/agenda',
  '/contratos', '/contratos/:id/extrato', '/compradores', '/custos-materiais/:empreendimentoId', '/relatorio-custos', '/orcamento-projeto', '/controles-auxiliares/:empreendimentoId', '/materiais', '/estoque-materiais', '/comunicacao', '/arquivos-projeto', '/diario'
];

export const ACESSO_BASE = {
  admin: TODAS_AS_PAGINAS,
  gestor: PAGES_GESTOR,
  usuario: PAGES_USUARIO,
  corretor: PAGES_CORRETOR,
  financeiro: PAGES_FINANCEIRO
};

export const ROLE_LABELS = {
  admin: 'Gestor de Suporte',
  gestor: 'Gestor',
  usuario: 'Usuário',
  corretor: 'Corretor',
  financeiro: 'Financeiro'
};

// Lista de páginas para o seletor de "páginas extras" na tela de Usuários
export const PAGINAS_DISPONIVEIS = [
  { path: '/', label: 'Relatórios / DRE' },
  { path: '/empreendimentos', label: 'Projetos' },
  { path: '/novo-empreendimento', label: 'Novo Projeto' },
  { path: '/estoque', label: 'Estoque' },
  { path: '/propostas', label: 'Propostas' },
  { path: '/contratos', label: 'Contratos' },
  { path: '/contratos/:id/extrato', label: 'Extrato de Contrato' },
  { path: '/parcelas', label: 'Parcelas' },
  { path: '/compradores', label: 'Compradores' },
  { path: '/financeiro', label: 'Lançamentos' },
  { path: '/fluxo-caixa', label: 'Fluxo de Caixa' },
  { path: '/gestao-capital', label: 'Gestão Financeira' },
  { path: '/gestao-patrimonial', label: 'Gestão Patrimonial' },
  { path: '/importar-lancamentos', label: 'Importar Lançamentos' },
  { path: '/importacoes', label: 'Importações' },
  { path: '/notas-fiscais', label: 'Notas Fiscais' },
  { path: '/importar-notas', label: 'Importar NF-e' },
  { path: '/fases-obra', label: 'Etapas da Obra' },
  { path: '/orcamento-projeto', label: 'Orçamento de Projeto' },
  { path: '/materiais', label: 'Materiais / Insumos' },
  { path: '/estoque-materiais', label: 'Estoque de Materiais' },
  { path: '/relatorios', label: 'Relatórios / DRE' },
  { path: '/custos-materiais/:empreendimentoId', label: 'Custos por Material/Fornecedor' },
  { path: '/relatorio-custos', label: 'Relatório de Custos' },
  { path: '/fornecedores', label: 'Fornecedores' },
  { path: '/importar-fornecedores', label: 'Importar Fornecedores' },
  { path: '/importar-capital', label: 'Importar Capital' },
  { path: '/indices', label: 'Índices' },
  { path: '/agenda', label: 'Agenda' },
  { path: '/canais', label: 'Canais (WhatsApp e Redes)' },
  { path: '/completar-cadastro', label: 'Dados da Empresa' },
  { path: '/empresas', label: 'Empresas' },
  { path: '/usuarios', label: 'Usuários' },
  { path: '/limpeza-dados', label: 'Limpeza de Dados' },
  { path: '/assinatura', label: 'Assinatura' },
  { path: '/comunicacao', label: 'Comunicação' },
  { path: '/controles-auxiliares/:empreendimentoId', label: 'Controles Auxiliares' },
  { path: '/arquivos-projeto', label: 'Arquivos dos Projetos' },
  { path: '/diario', label: 'Diário de Obra' }
];

export function getBasePaths(role) {
  return ACESSO_BASE[role] || ACESSO_BASE.usuario;
}

function routeToRegex(route) {
  return new RegExp('^' + route.replace(/:[^/]+/g, '[^/]+') + '$');
}

export function canAccessPath(user, pathname) {
  const role = user?.role || 'usuario';
  const base = getBasePaths(role);
  const extras = Array.isArray(user?.paginas_extras) ? user.paginas_extras : [];
  const allowed = [...base, ...extras];
  return allowed.some((r) => routeToRegex(r).test(pathname));
}

export function getAccessiblePaths(user) {
  const role = user?.role || 'usuario';
  const base = getBasePaths(role);
  const extras = Array.isArray(user?.paginas_extras) ? user.paginas_extras : [];
  return new Set([...base, ...extras]);
}

// Página inicial por perfil: gestores veem o DRE, demais roles vão para Lançamentos,
// e corretores (sem acesso ao financeiro) caem no Estoque.
export function getHomePage(user) {
  const role = user?.role || 'usuario';
  if (role === 'corretor') return '/estoque';
  return '/dashboard';
}

export function isNavItemVisible(user, path) {
  const accessible = getAccessiblePaths(user);
  return [...accessible].some((r) => r === path || r.startsWith(path + '/'));
}