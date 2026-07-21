import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Building2, Wallet, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/AuthContext';
import { getHomePage } from '@/lib/acesso';

export default function MobileTabBar() {
  const location = useLocation();
  const { user } = useAuth();
  const homePath = getHomePage(user);

  const tabs = [
    { label: 'Início', path: homePath, icon: LayoutDashboard, isHome: true },
    { label: 'Projetos', path: '/empreendimentos', icon: Building2 },
    { label: 'Financeiro', path: '/financeiro', icon: Wallet },
    { label: 'Agenda', path: '/agenda', icon: Calendar },
  ];

  const isActive = (t) =>
    t.isHome ? location.pathname === t.path : location.pathname.startsWith(t.path);

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-slate-200 pb-safe shadow-[0_-2px_8px_rgba(0,0,0,0.06)]"
      aria-label="Navegação principal"
    >
      <div className="flex items-stretch justify-around h-14">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = isActive(t);
          return (
            <Link
              key={t.label}
              to={t.path}
              onClick={(e) => {
                if (location.pathname === t.path) {
                  e.preventDefault();
                  const main = document.querySelector('main');
                  if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 flex-1 no-select transition-colors',
                active ? 'text-[#E07B39]' : 'text-slate-400'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}