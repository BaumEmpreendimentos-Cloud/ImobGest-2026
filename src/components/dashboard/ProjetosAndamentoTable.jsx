import React from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { formatDate, statusColors, statusLabels } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function ProjetosAndamentoTable({ empreendimentos, loading }) {
  const ativos = (empreendimentos || []).filter((e) => e.status === 'em_obra' || e.status === 'planejamento');

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="font-semibold text-slate-700">Projetos em andamento</h2>
          <p className="text-xs text-slate-400 mt-0.5">{ativos.length} empreendimentos ativos</p>
        </div>
        <Link to="/empreendimentos" className="text-xs text-[#E07B39] hover:underline">
          Ver todos
        </Link>
      </div>

      {loading ? (
        <div className="px-5 py-8 text-center text-sm text-slate-400">Carregando projetos…</div>
      ) : ativos.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-slate-400">Nenhum projeto em andamento</div>
      ) : (
        <>
          {/* Desktop table */}
          <table className="hidden md:table w-full">
            <thead>
              <tr className="bg-slate-50/60 text-left text-xs text-slate-500 uppercase tracking-wide">
                <th className="px-5 py-2.5 font-medium">Projeto</th>
                <th className="px-5 py-2.5 font-medium">Prazo</th>
                <th className="px-5 py-2.5 font-medium">Situação</th>
                <th className="px-5 py-2.5 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {ativos.slice(0, 6).map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium text-slate-700">{emp.nome}</p>
                    <p className="text-xs text-slate-400">{emp.cidade || '—'}{emp.estado ? ` / ${emp.estado}` : ''}</p>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-600">{formatDate(emp.data_prevista_entrega)}</td>
                  <td className="px-5 py-3">
                    <span className={cn('text-[11px] px-2 py-0.5 rounded-full border font-medium', statusColors[emp.status] || 'bg-gray-100 text-gray-600 border-gray-200')}>
                      {statusLabels[emp.status] || emp.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link to={`/empreendimentos/${emp.id}`} className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#E07B39] transition-colors">
                      <Eye className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-slate-50">
            {ativos.slice(0, 6).map((emp) => (
              <Link key={emp.id} to={`/empreendimentos/${emp.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50/50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{emp.nome}</p>
                  <p className="text-xs text-slate-400">{emp.cidade || '—'}{emp.estado ? ` / ${emp.estado}` : ''} · {formatDate(emp.data_prevista_entrega)}</p>
                </div>
                <span className={cn('text-[11px] px-2 py-0.5 rounded-full border font-medium shrink-0 ml-3', statusColors[emp.status] || 'bg-gray-100 text-gray-600 border-gray-200')}>
                  {statusLabels[emp.status] || emp.status}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}