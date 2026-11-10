import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Plus, Building2, MapPin, Calendar, FolderOpen, KeyRound } from 'lucide-react';
import { formatCurrency, formatDate, statusColors, statusLabels } from '@/lib/format';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

export default function Empreendimentos() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async (silent) => {
    if (!silent) setLoading(true);
    try {
      const data = await base44.entities.Empreendimento.list('-created_date', 100);
      setItems(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  usePullToRefresh(() => loadData(true));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Projetos</h1>
          <p className="text-slate-500 text-sm mt-1">Gestão de projetos imobiliários</p>
        </div>
        <Button onClick={() => navigate('/novo-empreendimento')} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Novo Projeto
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhum projeto cadastrado ainda.</p>
          <Button onClick={() => navigate('/novo-empreendimento')} variant="outline" className="mt-4">Criar primeiro projeto</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow group">
              <div className={`h-28 flex items-center justify-center relative ${item.categoria_projeto === 'aluguel' ? 'bg-gradient-to-br from-[#E07B39] to-[#c96a2e]' : 'bg-gradient-to-br from-[#1B3A5C] to-[#2a4f7a]'}`}>
                {item.categoria_projeto === 'aluguel' ? <KeyRound className="w-10 h-10 text-white/30" /> : <Building2 className="w-10 h-10 text-white/30" />}
                <span className={`absolute top-3 right-3 text-[10px] px-2 py-0.5 rounded-full border font-medium ${statusColors[item.status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                  {statusLabels[item.status] || item.status}
                </span>
                {item.categoria_projeto === 'aluguel' && (
                  <span className="absolute top-3 left-3 text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-medium">Aluguel</span>
                )}
              </div>
              <div className="p-4">
                <Link to={`/empreendimentos/${item.id}`}>
                  <h3 className="font-semibold text-slate-800 group-hover:text-[#E07B39] transition-colors">{item.nome}</h3>
                </Link>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                  <MapPin className="w-3 h-3" /> {item.cidade || '—'} / {item.estado || '—'}
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                  <Calendar className="w-3 h-3" /> Entrega: {formatDate(item.data_prevista_entrega)}
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <div>
                    {item.categoria_projeto === 'aluguel' ? (
                      <>
                        <p className="text-[10px] text-slate-400">Capital Inicial</p>
                        <p className="text-sm font-medium text-slate-700">{formatCurrency((Number(item.aluguel_preco_aquisicao) || 0) + (Number(item.aluguel_custo_itbi_cartorio) || 0) + (Number(item.aluguel_custo_reforma_mobilia) || 0) + (Number(item.aluguel_custo_corretagem) || 0))}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] text-slate-400">Orçamento Obra</p>
                        <p className="text-sm font-medium text-slate-700">{formatCurrency(item.orcamento_total_obra)}</p>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button asChild size="sm" variant="ghost" className="text-xs text-slate-500 hover:text-[#1B3A5C]">
                      <Link to="/arquivos-projeto">
                        <FolderOpen className="w-3.5 h-3.5 mr-1" /> Arquivos
                      </Link>
                    </Button>
                    {item.categoria_projeto === 'aluguel' ? (
                      <Button asChild size="sm" variant="ghost" className="text-xs text-[#E07B39]">
                        <Link to={`/empreendimentos/${item.id}/aluguel`}>Ver Aluguel</Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant="ghost" className="text-xs text-[#E07B39]">
                        <Link to={`/empreendimentos/${item.id}`}>Ver Detalhes</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}