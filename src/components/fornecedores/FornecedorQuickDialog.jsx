import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

const emptyForm = {
  nome: '', cnpj: '', email: '', telefone: '', categoria_servico: 'construcao',
  regime_tributario: 'simples_nacional_normal', gera_credito_fiscal: false,
  endereco: '', cidade: '', estado: '', contato_responsavel: ''
};

const REGIMES = [
  { value: 'simples_nacional_normal', label: 'Simples Nacional Normal', geraCredito: false },
  { value: 'simples_nacional_regular', label: 'Simples Nacional Regular', geraCredito: true },
  { value: 'simples_nacional_hibrido', label: 'Simples Nacional Híbrido', geraCredito: true },
  { value: 'cbs_ibs', label: 'CBS/IBS', geraCredito: true },
];

export default function FornecedorQuickDialog({ open, onOpenChange, onSaved, empresas = [], empresaId = null }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selEmpresa, setSelEmpresa] = useState(empresaId || '');

  React.useEffect(() => { if (empresaId) setSelEmpresa(empresaId); }, [empresaId]);

  const handleSave = async () => {
    if (!form.nome || !form.cnpj) return;
    const eid = selEmpresa || empresaId;
    if (!eid) { alert('Selecione uma empresa antes de cadastrar o fornecedor.'); return; }
    setSaving(true);
    try {
      const novo = await base44.entities.Fornecedor.create({ ...form, empresa_id: eid });
      onSaved(novo);
      setForm(emptyForm);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Cadastrar Novo Fornecedor</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          {!empresaId && empresas.length > 0 && (
            <div className="col-span-2">
              <Label>Empresa *</Label>
              <Select value={selEmpresa} onValueChange={setSelEmpresa}>
                <SelectTrigger><SelectValue placeholder="Selecionar empresa..." /></SelectTrigger>
                <SelectContent>{empresas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="col-span-2"><Label>Nome / Razão Social *</Label><Input value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} /></div>
          <div><Label>CNPJ *</Label><Input value={form.cnpj} onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
          <div>
            <Label>Categoria de Serviço</Label>
            <Select value={form.categoria_servico} onValueChange={v => setForm(f => ({ ...f, categoria_servico: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="construcao">Construção</SelectItem>
                <SelectItem value="acabamento">Acabamento</SelectItem>
                <SelectItem value="eletrica">Elétrica</SelectItem>
                <SelectItem value="hidraulica">Hidráulica</SelectItem>
                <SelectItem value="fundacao">Fundação</SelectItem>
                <SelectItem value="estrutura">Estrutura</SelectItem>
                <SelectItem value="terraplenagem">Terraplenagem</SelectItem>
                <SelectItem value="corretagem">Corretagem</SelectItem>
                <SelectItem value="outros">Outros</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label>Regime Tributário</Label>
            <Select
              value={form.regime_tributario}
              onValueChange={v => {
                const regime = REGIMES.find(r => r.value === v);
                setForm(f => ({ ...f, regime_tributario: v, gera_credito_fiscal: regime?.geraCredito || false }));
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {REGIMES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 flex items-center gap-2 bg-slate-50 rounded-md px-3 py-2.5 border border-slate-200">
            <input
              type="checkbox"
              id="gera-credito-quick"
              checked={!!form.gera_credito_fiscal}
              onChange={e => setForm(f => ({ ...f, gera_credito_fiscal: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-300 text-[#E07B39] focus:ring-[#E07B39]"
            />
            <label htmlFor="gera-credito-quick" className="text-sm text-slate-700 cursor-pointer">
              Gera crédito fiscal {form.gera_credito_fiscal && <span className="text-green-600 font-medium">(gera crédito)</span>}
            </label>
          </div>
          <div><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} /></div>
          <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
          <div><Label>Cidade</Label><Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} /></div>
          <div><Label>Estado</Label><Input value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.nome || !form.cnpj} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Salvar Fornecedor
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}