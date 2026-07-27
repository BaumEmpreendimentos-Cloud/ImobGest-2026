import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Copy, Loader2 } from 'lucide-react';

const BUILTINS = ['id', 'created_date', 'updated_date', 'created_by_id'];

const strip = (obj) => {
  const out = {};
  for (const k in obj) if (!BUILTINS.includes(k)) out[k] = obj[k];
  return out;
};

export default function DuplicarEmpreendimentoDialog({ open, onOpenChange, empreendimento, blocos = [], unidades = [], onDone }) {
  const [novoNome, setNovoNome] = useState('');
  const [copiarUnidades, setCopiarUnidades] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && empreendimento?.nome) setNovoNome(`${empreendimento.nome} (Cópia)`);
  }, [open, empreendimento]);

  const handleDuplicate = async () => {
    if (!novoNome.trim() || !empreendimento) return;
    setSaving(true);
    try {
      // 1. Clonar empreendimento
      const empData = strip(empreendimento);
      empData.nome = novoNome.trim();
      empData.ativo = true;
      const novoEmp = await base44.entities.Empreendimento.create(empData);

      // 2. Clonar blocos e mapear IDs antigos -> novos
      const blocoMap = {};
      if (blocos.length > 0) {
        const novosBlocos = await base44.entities.Bloco.bulkCreate(
          blocos.map(b => ({ ...strip(b), empreendimento_id: novoEmp.id }))
        );
        novosBlocos.forEach((nb, i) => { blocoMap[blocos[i].id] = nb.id; });
      }

      // 3. Clonar unidades (status resetado para 'disponivel')
      if (copiarUnidades && unidades.length > 0) {
        const novasUnidades = unidades.map(u => ({
          ...strip(u),
          empreendimento_id: novoEmp.id,
          bloco_id: blocoMap[u.bloco_id] || null,
          status: 'disponivel',
        }));
        // bulkCreate em lotes de 100
        for (let i = 0; i < novasUnidades.length; i += 100) {
          await base44.entities.Unidade.bulkCreate(novasUnidades.slice(i, i + 100));
        }
      }

      onDone(novoEmp.id);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      alert('Erro ao duplicar projeto: ' + (e?.message || e));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Copy className="w-4 h-4" /> Clonar Projeto</DialogTitle>
          <DialogDescription>
            Cria uma cópia do projeto "{empreendimento?.nome}" com todos os dados, blocos e unidades. As unidades serão criadas como "disponível". Lançamentos, contratos e parcelas não são copiados.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Nome do novo projeto *</Label>
            <Input value={novoNome} onChange={e => setNovoNome(e.target.value)} placeholder="Nome do projeto" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
            <Checkbox checked={copiarUnidades} onCheckedChange={v => setCopiarUnidades(!!v)} />
            Copiar blocos e unidades
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleDuplicate} disabled={saving || !novoNome.trim()} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Copy className="w-4 h-4 mr-2" />}
            Clonar Projeto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}