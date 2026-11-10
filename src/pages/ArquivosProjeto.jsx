import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FolderOpen, Plus, Search, Download, Eye, Pencil, Trash2, Loader2, FileText, FileSpreadsheet, FileType, ChevronDown, ChevronRight } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ArquivoProjetoFormDialog from '@/components/arquivos/ArquivoProjetoFormDialog';

function FileIcon({ type }) {
  const ext = (type || '').toLowerCase();
  if (['xls', 'xlsx'].includes(ext)) return <FileSpreadsheet className="w-5 h-5 text-green-600" />;
  if (['doc', 'docx'].includes(ext)) return <FileText className="w-5 h-5 text-blue-600" />;
  return <FileType className="w-5 h-5 text-red-600" />;
}

export default function ArquivosProjeto() {
  const { user } = useAuth();
  const { toast } = useToast();
  const empresaId = user?.empresa_id;

  const [arquivos, setArquivos] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroEmpreendimento, setFiltroEmpreendimento] = useState('todos');
  const [busca, setBusca] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editArquivo, setEditArquivo] = useState(null);
  const [excluirArquivo, setExcluirArquivo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});

  const carregar = async () => {
    setLoading(true);
    try {
      const [arqs, emps] = await Promise.all([
        base44.entities.ArquivoProjeto.list('-updated_date', 500),
        base44.entities.Empreendimento.list('-created_date', 200),
      ]);
      setArquivos(arqs || []);
      setEmpreendimentos(emps || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); }, []);

  const arquivosFiltrados = useMemo(() => {
    let list = arquivos;
    if (filtroEmpreendimento !== 'todos') {
      list = list.filter((a) => a.empreendimento_id === filtroEmpreendimento);
    }
    if (busca.trim()) {
      const q = busca.toLowerCase();
      list = list.filter((a) =>
        (a.descricao || '').toLowerCase().includes(q) ||
        (a.comentarios || '').toLowerCase().includes(q) ||
        (a.file_name || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [arquivos, filtroEmpreendimento, busca]);

  // Agrupar por empreendimento
  const arquivosPorEmpreendimento = useMemo(() => {
    const map = {};
    arquivosFiltrados.forEach((a) => {
      const key = a.empreendimento_id || 'sem-projeto';
      if (!map[key]) map[key] = { nome: a.empreendimento_nome || 'Sem projeto', itens: [] };
      map[key].itens.push(a);
    });
    return map;
  }, [arquivosFiltrados]);

  const handleExcluir = async () => {
    if (!excluirArquivo) return;
    setExcluindo(true);
    try {
      await base44.entities.ArquivoProjeto.delete(excluirArquivo.id);
      toast({ description: 'Arquivo excluído com sucesso.' });
      setExcluirArquivo(null);
      await carregar();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao excluir: ' + (e.message || e) });
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1B3A5C] flex items-center justify-center">
            <FolderOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Arquivos dos Projetos</h1>
            <p className="text-slate-500 text-sm">Plantas, orçamentos, contratos e documentos vinculados</p>
          </div>
        </div>
        <Button onClick={() => { setEditArquivo(null); setFormOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Adicionar Arquivo
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="w-full sm:w-64">
          <Select value={filtroEmpreendimento} onValueChange={setFiltroEmpreendimento}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os projetos</SelectItem>
              {empreendimentos.map((e) => (
                <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por descrição, comentário ou nome do arquivo..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" />
        </div>
      ) : arquivosFiltrados.length === 0 ? (
        <div className="text-center py-20">
          <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Nenhum arquivo encontrado.</p>
          <p className="text-slate-400 text-xs mt-1">Clique em "Adicionar Arquivo" para começar.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(arquivosPorEmpreendimento).map(([empId, grupo]) => {
            const expandido = !!expandedGroups[empId];
            return (
            <div key={empId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <button
                className="w-full bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2 hover:bg-slate-100 transition-colors text-left"
                onClick={() => setExpandedGroups(prev => ({ ...prev, [empId]: !prev[empId] }))}
              >
                {expandido ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                <FolderOpen className="w-4 h-4 text-[#1B3A5C]" />
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  {grupo.nome}
                  <span className="text-xs font-normal text-slate-400">({grupo.itens.length})</span>
                </h3>
              </button>
              {expandido && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                      <th className="px-4 py-2 font-medium w-8"></th>
                      <th className="px-4 py-2 font-medium">Descrição</th>
                      <th className="px-4 py-2 font-medium hidden md:table-cell">Comentários</th>
                      <th className="px-4 py-2 font-medium hidden lg:table-cell w-40">Arquivo</th>
                      <th className="px-4 py-2 font-medium w-36 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grupo.itens.map((arq) => (
                      <tr key={arq.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-2.5"><FileIcon type={arq.file_type} /></td>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-slate-800 truncate max-w-[200px] lg:max-w-xs" title={arq.descricao}>{arq.descricao}</p>
                          <p className="text-xs text-slate-400 truncate md:hidden" title={arq.file_name}>{arq.file_name || '—'}</p>
                        </td>
                        <td className="px-4 py-2.5 hidden md:table-cell">
                          <p className="text-slate-500 truncate max-w-[240px]" title={arq.comentarios || ''}>{arq.comentarios || '—'}</p>
                        </td>
                        <td className="px-4 py-2.5 hidden lg:table-cell">
                          <p className="text-slate-500 truncate max-w-[140px]" title={arq.file_name}>{arq.file_name || '—'}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-1">
                            <Button asChild variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-500 hover:text-[#1B3A5C]">
                              <a href={arq.file_url} target="_blank" rel="noopener noreferrer" title="Visualizar">
                                <Eye className="w-4 h-4" />
                              </a>
                            </Button>
                            <Button asChild variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-500 hover:text-[#1B3A5C]">
                              <a href={arq.file_url} download title="Baixar">
                                <Download className="w-4 h-4" />
                              </a>
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-[#1B3A5C]" title="Editar"
                              onClick={() => { setEditArquivo(arq); setFormOpen(true); }}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-red-500" title="Excluir"
                              onClick={() => setExcluirArquivo(arq)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
            </div>
            );
          })}
        </div>
      )}

      <ArquivoProjetoFormDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditArquivo(null); }}
        onSaved={carregar}
        empreendimentos={empreendimentos}
        empresaId={empresaId}
        editArquivo={editArquivo}
      />

      <AlertDialog open={!!excluirArquivo} onOpenChange={(v) => { if (!v) setExcluirArquivo(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir arquivo</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o arquivo "{excluirArquivo?.descricao}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleExcluir(); }}
              disabled={excluindo}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {excluindo ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}