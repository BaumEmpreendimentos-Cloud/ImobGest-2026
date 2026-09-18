import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UploadCloud, Loader2, FileText, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';

const EXTENSOES_PERMITIDAS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];

function getExtensao(nome) {
  const parts = nome.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export default function ArquivoProjetoFormDialog({ open, onOpenChange, onSaved, empreendimentos, empresaId, editArquivo }) {
  const { toast } = useToast();
  const [empreendimentoId, setEmpreendimentoId] = useState('');
  const [comentarios, setComentarios] = useState('');
  const [files, setFiles] = useState([]);
  const [descricaoEdit, setDescricaoEdit] = useState('');
  const [fileEdit, setFileEdit] = useState(null);
  const [fileUrlEdit, setFileUrlEdit] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (open) {
      setEmpreendimentoId(editArquivo?.empreendimento_id || '');
      setComentarios(editArquivo?.comentarios || '');
      setFiles([]);
      setDescricaoEdit(editArquivo?.descricao || '');
      setFileUrlEdit(editArquivo?.file_url || '');
      setFileEdit(null);
    }
  }, [open, editArquivo]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = [];
    selected.forEach(f => {
      const ext = getExtensao(f.name);
      if (!EXTENSOES_PERMITIDAS.includes(ext)) {
        toast({ variant: 'destructive', description: `${f.name}: formato não permitido. Aceitos: ${EXTENSOES_PERMITIDAS.join(', ').toUpperCase()}` });
        return;
      }
      const nomeSemExt = f.name.replace(/\.[^.]+$/, '');
      valid.push({ file: f, descricao: nomeSemExt });
    });
    if (valid.length) setFiles(prev => [...prev, ...valid]);
    e.target.value = '';
  };

  const handleFileEditChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = getExtensao(f.name);
    if (!EXTENSOES_PERMITIDAS.includes(ext)) {
      toast({ variant: 'destructive', description: `Formato não permitido. Aceitos: ${EXTENSOES_PERMITIDAS.join(', ').toUpperCase()}` });
      e.target.value = '';
      return;
    }
    setFileEdit(f);
  };

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx));
  const updateDescricao = (idx, val) => setFiles(prev => prev.map((f, i) => i === idx ? { ...f, descricao: val } : f));

  const handleSubmit = async () => {
    if (!empreendimentoId) { toast({ variant: 'destructive', description: 'Selecione o projeto.' }); return; }
    const emp = empreendimentos.find((e) => e.id === empreendimentoId);

    if (editArquivo) {
      if (!descricaoEdit.trim()) { toast({ variant: 'destructive', description: 'Informe a descrição do arquivo.' }); return; }
      if (!fileUrlEdit && !fileEdit) { toast({ variant: 'destructive', description: 'Selecione um arquivo.' }); return; }

      let url = fileUrlEdit;
      let nome = editArquivo?.file_name || '';
      let ext = editArquivo?.file_type || '';

      setSalvando(true);
      try {
        if (fileEdit) {
          const res = await base44.integrations.Core.UploadPublicFile({ file: fileEdit });
          url = res.file_url;
          nome = fileEdit.name;
          ext = getExtensao(fileEdit.name);
        }
        const payload = {
          empresa_id: empresaId || undefined,
          empreendimento_id: empreendimentoId,
          empreendimento_nome: emp?.nome || '',
          descricao: descricaoEdit.trim(),
          comentarios: comentarios.trim() || undefined,
          file_url: url,
          file_name: nome,
          file_type: ext,
        };
        await base44.entities.ArquivoProjeto.update(editArquivo.id, payload);
        toast({ description: 'Arquivo atualizado com sucesso.' });
        onSaved?.();
        onOpenChange(false);
      } catch (e) {
        toast({ variant: 'destructive', description: 'Erro ao salvar: ' + (e.message || e) });
      } finally {
        setSalvando(false);
      }
      return;
    }

    if (files.length === 0) { toast({ variant: 'destructive', description: 'Selecione ao menos um arquivo.' }); return; }
    for (const f of files) {
      if (!f.descricao.trim()) { toast({ variant: 'destructive', description: 'Cada arquivo deve ter uma descrição.' }); return; }
    }

    setSalvando(true);
    let ok = 0;
    let err = 0;
    for (const f of files) {
      try {
        const res = await base44.integrations.Core.UploadPublicFile({ file: f.file });
        await base44.entities.ArquivoProjeto.create({
          empresa_id: empresaId || undefined,
          empreendimento_id: empreendimentoId,
          empreendimento_nome: emp?.nome || '',
          descricao: f.descricao.trim(),
          comentarios: comentarios.trim() || undefined,
          file_url: res.file_url,
          file_name: f.file.name,
          file_type: getExtensao(f.file.name),
        });
        ok++;
      } catch (e) {
        err++;
        console.error('Erro ao salvar arquivo:', f.file.name, e);
      }
    }
    setSalvando(false);
    if (ok > 0) {
      toast({ description: `${ok} arquivo(s) cadastrado(s)${err > 0 ? `, ${err} com erro.` : '.'}` });
      onSaved?.();
      onOpenChange(false);
    } else {
      toast({ variant: 'destructive', description: 'Erro ao salvar os arquivos.' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editArquivo ? 'Editar Arquivo' : 'Adicionar Arquivos'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="mb-1.5 block">Projeto Vinculado *</Label>
            <Select value={empreendimentoId} onValueChange={setEmpreendimentoId}>
              <SelectTrigger><SelectValue placeholder="Selecione o projeto" /></SelectTrigger>
              <SelectContent>
                {empreendimentos.map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {editArquivo ? (
            <>
              <div>
                <Label className="mb-1.5 block">Descrição *</Label>
                <Input
                  value={descricaoEdit}
                  onChange={(e) => setDescricaoEdit(e.target.value)}
                  placeholder="Ex.: Projeto elétrico, Orçamento revisado, Contrato de prestação..."
                />
              </div>
              <div>
                <Label className="mb-1.5 block">Arquivo (PDF, DOC ou XLS)</Label>
                <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-md cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
                  <UploadCloud className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{fileEdit ? fileEdit.name : (editArquivo?.file_name || 'Selecionar arquivo...')}</span>
                  <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={handleFileEditChange} />
                </label>
                {fileUrlEdit && !fileEdit && (
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Arquivo atual: {editArquivo?.file_name}</p>
                )}
              </div>
            </>
          ) : (
            <div>
              <Label className="mb-1.5 block">Arquivos (PDF, DOC ou XLS) *</Label>
              <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-md cursor-pointer hover:bg-slate-50 text-sm text-slate-600 mb-2">
                <UploadCloud className="w-4 h-4 text-slate-400" />
                <span>Selecionar arquivos...</span>
                <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" multiple onChange={handleFileChange} />
              </label>
              {files.length > 0 && (
                <div className="space-y-2">
                  {files.map((f, idx) => (
                    <div key={idx} className="flex items-center gap-2 border border-slate-200 rounded-md p-2">
                      <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <Input
                        value={f.descricao}
                        onChange={(e) => updateDescricao(idx, e.target.value)}
                        placeholder="Descrição"
                        className="h-8 text-sm flex-1"
                      />
                      <span className="text-xs text-slate-400 truncate max-w-[120px]" title={f.file.name}>{f.file.name}</span>
                      <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-red-500" onClick={() => removeFile(idx)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <Label className="mb-1.5 block">Comentários</Label>
            <Textarea
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
              placeholder="Observações adicionais sobre o(s) arquivo(s)..."
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={salvando} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            {editArquivo ? 'Atualizar' : `Salvar${files.length > 1 ? ` (${files.length})` : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}