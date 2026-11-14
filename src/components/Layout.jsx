import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/AuthContext';
import { canAccessPath, isNavItemVisible, ROLE_LABELS, getHomePage } from '@/lib/acesso';
import { base44 } from '@/api/base44Client';
import { APP_VERSION, BUILD_DATE } from '@/lib/version';
import MobileTabBar from './MobileTabBar';
import PageTransition from './PageTransition';
import { Image } from '@/components/ui/image';
import {
  LayoutDashboard, Building2, Boxes, FileText, ScrollText,
  Receipt, Users, HardHat, Wallet, TrendingUp, Calendar,
  BarChart3, LineChart, Upload, Menu, ChevronRight, ChevronLeft, FileUp, Layers, Landmark, Package, Calculator, FolderOpen,
  Building, UserCog, LogOut, ShieldAlert, Trash2, Crown, CreditCard, MessageSquare, PieChart, Share2, BookOpen
} from 'lucide-react';
import NotificacaoBadge from './comunicacao/NotificacaoBadge';
import AlertasAgendaBadge from './agenda/AlertasAgendaBadge';
import EscutaPushAgenda from './agenda/EscutaPushAgenda';

const navGroups = [
  {
    label: 'Principal',
    items: [
      { label: 'Relatórios / DRE', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Projetos', path: '/empreendimentos', icon: Building2 },
      { label: 'Estoque', path: '/estoque', icon: Boxes },
      { label: 'Orçamentos', path: '/orcamento-projeto', icon: Calculator },
      { label: 'Comunicação', path: '/comunicacao', icon: MessageSquare },
      { label: 'Diário de Obra', path: '/diario', icon: BookOpen },
    ]
  },
  {
    label: 'Comercial',
    items: [
      { label: 'Propostas', path: '/propostas', icon: FileText },
      { label: 'Contratos', path: '/contratos', icon: ScrollText },
      { label: 'Parcelas', path: '/parcelas', icon: Receipt },
      { label: 'Compradores', path: '/compradores', icon: Users },
    ]
  },
  {
    label: 'Financeiro',
    items: [
      { label: 'Lançamentos', path: '/financeiro', icon: Wallet },
      { label: 'Fluxo de Caixa', path: '/fluxo-caixa', icon: LineChart },
      { label: 'Gestão Financeira', path: '/gestao-capital', icon: Landmark },
      { label: 'Relatório de Custos', path: '/relatorio-custos', icon: BarChart3 },
    ]
  },
  {
    label: 'Operacional',
    items: [
      { label: 'Fornecedores', path: '/fornecedores', icon: HardHat },
      { label: 'Índices', path: '/indices', icon: TrendingUp },
      { label: 'Etapas da Obra', path: '/fases-obra', icon: Layers },
      { label: 'Materiais', path: '/materiais', icon: Package },
      { label: 'Estoque de Materiais', path: '/estoque-materiais', icon: Boxes },
      { label: 'Importações', path: '/importacoes', icon: Upload },
      { label: 'Notas Fiscais', path: '/notas-fiscais', icon: FileText },
      { label: 'Arquivos dos Projetos', path: '/arquivos-projeto', icon: FolderOpen },
    ]
  },
  {
    label: 'Administração',
    items: [
      { label: 'Dados da Empresa', path: '/completar-cadastro', icon: Building },
      { label: 'Empresas', path: '/empresas', icon: Building },
      { label: 'Usuários', path: '/usuarios', icon: UserCog },
      { label: 'Canais', path: '/canais', icon: Share2 },
      { label: 'Assinatura', path: '/assinatura', icon: Crown },
      { label: 'Gestão de Assinaturas', path: '/gestao-assinaturas', icon: CreditCard },
      { label: 'Limpeza de Dados', path: '/limpeza-dados', icon: Trash2 },
    ]
  },
];

function AcessoNegado() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-20">
      <ShieldAlert className="w-12 h-12 text-amber-500 mb-3" />
      <h2 className="text-xl font-semibold text-slate-800">Acesso restrito</h2>
      <p className="text-slate-500 mt-1 max-w-md">
        Você não tem permissão para acessar esta página. Solicite liberação ao gestor da sua empresa.
      </p>
    </div>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    const allCollapsed = Object.fromEntries(navGroups.map((g) => [g.label, true]));
    try {
      const saved = localStorage.getItem('sidebar_collapsed');
      return saved ? { ...allCollapsed, ...JSON.parse(saved) } : allCollapsed;
    } catch { return allCollapsed; }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [empresaNome, setEmpresaNome] = useState('');

  useEffect(() => {
    let active = true;
    if (user?.empresa_id) {
      base44.entities.Empresa.get(user.empresa_id)
        .then((e) => {
          if (!active) return;
          setEmpresaNome(e?.nome || '');
          if (e && e.cadastro_completo === false) {
            navigate('/completar-cadastro', { replace: true });
          }
        })
        .catch(() => { if (active) setEmpresaNome(''); });
    } else {
      setEmpresaNome('');
    }
    return () => { active = false; };
  }, [user?.empresa_id]);

  useEffect(() => {
    try { localStorage.setItem('sidebar_collapsed', JSON.stringify(collapsed)); } catch {}
  }, [collapsed]);

  const toggleGroup = (label) => setCollapsed((c) => ({ ...c, [label]: !c[label] }));

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const itemVisible = (path) => isNavItemVisible(user, path);
  const podeAcessarAtual = canAccessPath(user, location.pathname);
  const homePath = getHomePage(user);
  const rootTabPaths = [homePath, '/empreendimentos', '/financeiro', '/agenda'];
  const isSubPage = !rootTabPaths.includes(location.pathname);

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <Image
          src="https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/482304f0e_prumo_logo_512x512.png"
          alt="Prumo Web"
          fittingType="fill"
          className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0"
        />
        <div className="min-w-0">
          <h1 className="text-white font-bold text-xl leading-tight">Prumo Web</h1>
          <p className="text-white/50 text-sm">Gestão Imobiliária</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {itemVisible('/agenda') && (
          <div className="pb-4 border-b border-white/10">
            <Link
              to="/agenda"
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group',
                isActive('/agenda')
                  ? 'bg-[#E07B39] text-white font-medium shadow-sm'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <Calendar className={cn('w-4 h-4 flex-shrink-0', isActive('/agenda') ? 'text-white' : 'text-white/50 group-hover:text-white')} />
              <span className="flex-1">Agenda</span>
              <AlertasAgendaBadge />
              {isActive('/agenda') && <ChevronRight className="w-3.5 h-3.5" />}
            </Link>
          </div>
        )}
        {navGroups.map((group) => {
          const items = group.items.filter((i) => itemVisible(i.path));
          if (items.length === 0) return null;
          const isCollapsed = collapsed[group.label];
          const hasActive = items.some((i) => isActive(i.path));
          return (
            <div key={group.label}>
              <button
                type="button"
                onClick={() => toggleGroup(group.label)}
                className="w-full flex items-center justify-between px-3 py-1.5 mb-1.5 hover:bg-white/5 rounded-md transition-colors group"
              >
                <span className="text-white/40 group-hover:text-white/70 text-[10px] font-semibold uppercase tracking-wider">
                  {group.label}
                </span>
                <ChevronRight className={cn('w-3 h-3 text-white/40 group-hover:text-white/70 transition-transform', isCollapsed ? '' : 'rotate-90')} />
              </button>
              {!isCollapsed && (
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 group',
                          active
                            ? 'bg-[#E07B39] text-white font-medium shadow-sm'
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        )}
                      >
                        <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-white' : 'text-white/50 group-hover:text-white')} />
                        <span className="flex-1">{item.label}</span>
                        {item.path === '/comunicacao' && <NotificacaoBadge />}
                        {active && <ChevronRight className="w-3.5 h-3.5" />}
                      </Link>
                    );
                  })}
                </div>
              )}
              {isCollapsed && hasActive && (
                <div className="px-3 py-1 text-[10px] text-[#E07B39]">● item ativo</div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-white/10">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
            {(user?.full_name || user?.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-medium truncate">{user?.full_name || user?.email}</p>
            <p className="text-white/50 text-[10px] truncate">
              {ROLE_LABELS[user?.role] || user?.role}{empresaNome ? ` · ${empresaNome}` : ''}
            </p>
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors mb-2"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
        <p className="text-white/40 text-[10px] text-center">© 2026 Prumo Web</p>
        <p className="text-white/30 text-[9px] text-center tabular-nums">{APP_VERSION} · {BUILD_DATE}</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F9FA]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-shrink-0 bg-[#1B3A5C] overflow-hidden">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[60] flex">
          <div className="w-60 bg-[#1B3A5C] flex-shrink-0 pt-safe">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-3 py-2 bg-[#1B3A5C] flex-shrink-0 pt-safe">
          {isSubPage ? (
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Voltar"
              className="text-white p-2 -ml-1 touch-manipulation flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="text-white p-2 -ml-1 touch-manipulation flex items-center justify-center min-w-[44px] min-h-[44px]"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
          <div className="flex items-center gap-2 pr-1">
            <Image
              src="https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/482304f0e_prumo_logo_512x512.png"
              alt="Prumo Web"
              fittingType="fill"
              className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0"
            />
            <span className="text-white font-bold text-sm">Prumo Web</span>
          </div>
          <div className="w-11" aria-hidden="true" />
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
          <PageTransition>{podeAcessarAtual ? <Outlet /> : <AcessoNegado />}</PageTransition>
        </main>
      </div>

      <MobileTabBar />
      <EscutaPushAgenda />

      {/* Marca d'água */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[35] hidden lg:block">
        <Image
          src="https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/e27272a8c_logo_azul.PNG"
          alt="Prumo Web"
          fittingType="fit"
          className="w-28 h-28 opacity-[0.12]"
        />
      </div>
    </div>
  );
}