import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, ExternalLink, Share2 } from 'lucide-react';
import RedeSocialFormDialog from './RedeSocialFormDialog';
import { REDE_LABELS } from '@/lib/whatsapp';

export default function RedesSociaisList({ user }) {
  const [redes, setRedes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const carregar = async () => {
    try {
      const lista = await base44.entities.RedeSocial.list('rede', 100);
      setRedes(lista);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { carregar(); }, []);

  const toggleAtivo = async (rede) => {
    setRedes((prev) => prev.map((r) => (r.id === rede.id ? { ...r, ativo: !rede.ativo } : r)));
    try {
      await base44.entities.RedeSocial.update(rede.id, { ativo: !rede.ativo });
    } catch (e) {
      setRedes((prev) => prev.map((r) => (r.id === rede.id ? { ...r, ativo: rede.ativo } : r)));
      alert('Erro ao atualizar.');
    }
  };

  const excluir = async (rede) => {
    if (!confirm(`Excluir o perfil ${rede.perfil}?`)) return;
    try {
      await base44.entities.RedeSocial.delete(rede.id);
      carregar();
    } catch (e) {
      alert('Erro ao excluir: ' + (e.message || ''));
    }
  };

  if (loading) {
    return <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">Carregando...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-800">Perfis das redes sociais</h3>
          <p className="text-xs text-slate-500">
            Cadastre os perfis oficiais. As postagens são agendadas na Agenda, no tipo "Postagem em Rede Social".
          </p>
        </div>
        <Button
          onClick={() => { setEditing(null); setDialogOpen(true); }}
          className="bg-[#E07B39] hover:bg-[#c96a2e] text-white"
        >
          <Plus className="w-4 h-4 mr-1" /> Nova Rede
        </Button>
      </div>

      {redes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Share2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-400">Nenhuma rede social cadastrada ainda.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {redes.map((rede) => (
            <div key={rede.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0">
                <Share2 className="w-4 h-4 text-slate-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-slate-800 truncate">{rede.perfil}</p>
                  <Badge variant="outline" className="text-[10px]">{REDE_LABELS[rede.rede] || rede.rede}</Badge>
                  {!rede.ativo && <Badge variant="outline" className="text-[10px] text-slate-400">Inativo</Badge>}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 flex-wrap">
                  {rede.responsavel_nome && <span>Responsável: {rede.responsavel_nome}</span>}
                  {rede.observacao && <span className="truncate max-w-[260px]">{rede.observacao}</span>}
                </div>
              </div>
              {rede.url && (
                <a
                  href={rede.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-[#E07B39]"
                  title="Abrir perfil"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <Switch checked={rede.ativo !== false} onCheckedChange={() => toggleAtivo(rede)} />
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(rede); setDialogOpen(true); }}>
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => excluir(rede)}>
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <RedeSocialFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        rede={editing}
        user={user}
        onSaved={carregar}
      />
    </div>
  );
}