import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, BookOpen } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { getEmpresaId } from '@/lib/empresaContext';
import DiarioFormDialog from '@/components/diario/DiarioFormDialog';
import DiarioEntry from '@/components/diario/DiarioEntry';
import ReagendarLembreteDialog from '@/components/diario/ReagendarLembreteDialog';

export default function Diario() {
  const { user } = useAuth();
  const [anotacoes, setAnotacoes] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [detalhamentos, setDetalhamentos] = useState([]);
  const [fasesObra, setFasesObra] = useState([]);
  const [ordem, setOrdem] = useState('data');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [reagendarItem, setReagendarItem] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ans, emps, fors, dets, fases] = await Promise.all([
        base44.entities.DiarioObra.list('-created_date', 500),
        base44.entities.Empreendimento.list('-created_date', 100),
        base44.entities.Fornecedor.list('-created_date', 200),
        base44.entities.DetalhamentoFase.list('-created_date', 1000),
        base44.entities.FaseObra.filter({ ativa: true }),
      ]);
      setAnotacoes(ans);
      setEmpreendimentos([...emps].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setFornecedores([...fors].sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setDetalhamentos(dets.filter(d => d.ativo !== false).sort((a, b) => (a.nome || '').localeCompare(b.nome || '')));
      setFasesObra(fases);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (anotacao) => { setEditing(anotacao); setDialogOpen(true); };

  const handleDelete = async (anotacao) => {
    if (!confirm('Excluir esta anotação do diário?')) return;
    const anterior = anotacoes;
    setAnotacoes(prev => prev.filter(a => a.id !== anotacao.id));
    try {
      await base44.entities.DiarioObra.delete(anotacao.id);
      if (anotacao.evento_id) await base44.entities.Evento.delete(anotacao.evento_id);
    } catch (e) {
      setAnotacoes(anterior);
      alert('Erro ao excluir anotação.');
    }
  };

  const grupos = useMemo(() => {
    const porData = (a, b) => (b.data || '').localeCompare(a.data || '');
    const lista = [...anotacoes];
    if (ordem === 'data') {
      return [{ key: 'todas', label: null, items: lista.sort(porData) }];
    }
    const chave = (a) => ordem === 'obra'
      ? (a.fase_obra_nome || 'Sem etapa da obra')
      : (a.empreendimento_nome || 'Sem projeto');
    const map = new Map();
    lista.forEach(a => {
      const k = chave(a);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(a);
    });
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, items]) => ({ key: label, label, items: items.sort(porData) }));
  }, [anotacoes, ordem]);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Diário de Obra</h1>
          <p className="text-slate-500 text-sm mt-1">Anotações do dia a dia por projeto, insumo e fornecedor</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Nova Anotação
        </Button>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-slate-500">Ordenar por</span>
        <Select value={ordem} onValueChange={setOrdem}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="data">Data</SelectItem>
            <SelectItem value="projeto">Projeto</SelectItem>
            <SelectItem value="obra">Obra (etapa)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {anotacoes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Nenhuma anotação registrada no diário.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {grupos.map(grupo => (
            <div key={grupo.key} className="space-y-3">
              {grupo.label && (
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <h2 className="text-sm font-semibold text-slate-600">{grupo.label}</h2>
                  <span className="text-xs text-slate-400">{grupo.items.length} anotaç{grupo.items.length === 1 ? 'ão' : 'ões'}</span>
                </div>
              )}
              {grupo.items.map(anotacao => (
                <DiarioEntry key={anotacao.id} anotacao={anotacao} onEdit={openEdit} onDelete={handleDelete} onReagendar={setReagendarItem} />
              ))}
            </div>
          ))}
        </div>
      )}

      <DiarioFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        anotacao={editing}
        empreendimentos={empreendimentos}
        fornecedores={fornecedores}
        detalhamentos={detalhamentos}
        fasesObra={fasesObra}
        empresaId={user?.empresa_id || getEmpresaId()}
        autorNome={user?.full_name || user?.email}
        userId={user?.id}
        onSaved={loadData}
      />

      <ReagendarLembreteDialog
        open={!!reagendarItem}
        onOpenChange={(v) => { if (!v) setReagendarItem(null); }}
        anotacao={reagendarItem}
        onSaved={loadData}
      />
    </div>
  );
}