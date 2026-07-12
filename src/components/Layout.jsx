import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Building2, Boxes, FileText, ScrollText,
  Receipt, Users, HardHat, Wallet, TrendingUp, Calendar,
  BarChart3, Menu, X, ChevronRight, FileUp, Layers
} from 'lucide-react';

const navGroups = [
  {
    label: 'Principal',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard },
      { label: 'Empreendimentos', path: '/empreendimentos', icon: Building2 },
      { label: 'Estoque', path: '/estoque', icon: Boxes },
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
      { label: 'Importar NF-e', path: '/importar-notas', icon: FileUp },
      { label: 'Fases de Obra', path: '/fases-obra', icon: Layers },
      { label: 'Relatórios / DRE', path: '/relatorios', icon: BarChart3 },
    ]
  },
  {
    label: 'Operacional',
    items: [
      { label: 'Fornecedores', path: '/fornecedores', icon: HardHat },
      { label: 'Índices', path: '/indices', icon: TrendingUp },
      { label: 'Agenda', path: '/agenda', icon: Calendar },
    ]
  },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-9 h-9 rounded-lg bg-[#E07B39] flex items-center justify-center flex-shrink-0">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold text-sm leading-tight">ConstrutoraPRO</h1>
          <p className="text-white/50 text-[10px]">Gestão Imobiliária</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="text-white/40 text-[10px] font-semibold uppercase tracking-wider px-3 mb-1.5">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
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
                    {active && <ChevronRight className="w-3.5 h-3.5" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-white/10">
        <p className="text-white/40 text-[10px] text-center">© 2026 ConstrutoraPRO</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F9FA]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-shrink-0 bg-[#1B3A5C]">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-60 bg-[#1B3A5C] flex-shrink-0">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#1B3A5C] flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#E07B39] flex items-center justify-center">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold text-sm">ConstrutoraPRO</span>
          </div>
          <button onClick={() => setMobileOpen(true)} className="text-white p-1">
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}