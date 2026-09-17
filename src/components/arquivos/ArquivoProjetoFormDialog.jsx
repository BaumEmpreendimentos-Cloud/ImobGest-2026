import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UploadCloud, Loader2, FileText } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';

const EXTENSOES_PERMITIDAS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
const MIME_PERMITIDOS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

function getExtensao(nome) {
  const parts = nome.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export default function ArquivoProjetoFormDialog({ open, onOpenChange, onSaved, empreendimentos, empresaId, editArquivo }) {
  const { toast } = useToast();
  const [empreendimentoId, setEmpreendimentoId] = useState('');
  const [descricao, setDescricao] = useState('');
  const [comentarios, setComentarios] = useState('');
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [uploadando, setUploadando] = useState(false);

  useEffect(() => {
    if (open) {
      setEmpreendimentoId(editArquivo?.empreendimento_id || '');
      setDescricao(editArquivo?.descricao || '');
      setComentarios(editArquivo?.comentarios || '');
      setFileUrl(editArquivo?.file_url || '');
      setFile(null);
    }
  }, [open, editArquivo]);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = getExtensao(f.name);
    if (!EXTENSOES_PERMITIDAS.includes(ext)) {
      toast({ variant: 'destructive', description: `Formato não permitido. Aceitos: ${EXTENSOES_PERMITIDAS.join(', ').toUpperCase()}` });
      e.target.value = '';
      return;
    }
    setFile(f);
    setFileUrl('');
  };

  const handleUpload = async () => {
    if (!file) return null;
    setUploadando(true);
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      setFileUrl(res.file_url);
      return res.file_url;
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao enviar arquivo: ' + (e.message || e) });
      return null;
    } finally {
      setUploadando(false);
    }
  };

  const handleSubmit = async () => {
    if (!empreendimentoId) { toast({ variant: 'destructive', description: 'Selecione o projeto.' }); return; }
    if (!descricao.trim()) { toast({ variant: 'destructive', description: 'Informe a descrição do arquivo.' }); return; }

    let url = fileUrl;
    if (file && !url) {
      url = await handleUpload();
      if (!url) return;
    }
    if (!url) { toast({ variant: 'destructive', description: 'Selecione um arquivo.' }); return; }

    const emp = empreendimentos.find((e) => e.id === empreendimentoId);
    const ext = file ? getExtensao(file.name) : (editArquivo?.file_type || '');
    const nome = file ? file.name : (editArquivo?.file_name || '');

    setSalvando(true);
    try {
      const payload = {
        empresa_id: empresaId || undefined,
        empreendimento_id: empreendimentoId,
        empreendimento_nome: emp?.nome || '',
        descricao: descricao.trim(),
        comentarios: comentarios.trim() || undefined,
        file_url: url,
        file_name: nome,
        file_type: ext,
      };
      if (editArquivo) {
        await base44.entities.ArquivoProjeto.update(editArquivo.id, payload);
        toast({ description: 'Arquivo atualizado com sucesso.' });
      } else {
        await base44.entities.ArquivoProjeto.create(payload);
        toast({ description: 'Arquivo cadastrado com sucesso.' });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao salvar: ' + (e.message || e) });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editArquivo ? 'Editar Arquivo' : 'Adicionar Arquivo'}</DialogTitle>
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

          <div>
            <Label className="mb-1.5 block">Descrição *</Label>
            <Input
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: Projeto elétrico, Orçamento revisado, Contrato de prestação..."
            />
          </div>

          <div>
            <Label className="mb-1.5 block">Arquivo (PDF, DOC ou XLS) *</Label>
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-md cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
                <UploadCloud className="w-4 h-4 text-slate-400" />
                <span className="truncate">{file ? file.name : (editArquivo?.file_name || 'Selecionar arquivo...')}</span>
                <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={handleFileChange} />
              </label>
              {uploadando && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
            </div>
            {fileUrl && !file && (
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Arquivo atual: {editArquivo?.file_name}</p>
            )}
          </div>

          <div>
            <Label className="mb-1.5 block">Comentários</Label>
            <Textarea
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
              placeholder="Observações adicionais sobre o arquivo..."
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={salvando || uploadando} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            {editArquivo ? 'Atualizar' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}