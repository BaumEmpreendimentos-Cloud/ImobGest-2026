import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Building2, MapPin, DollarSign, CalendarDays, ClipboardList, Landmark } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';
import { formatCurrency } from '@/lib/format';

function generateCronograma(numMeses, dataInicio) {
  if (!numMeses || !dataInicio) return [];
  const start = new Date(dataInicio + 'T00:00:00');
  return Array.from({ length: numMeses }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return {
      mes_numero: i + 1,
      mes_referencia: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      mes_label: d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
      percentual: ''
    };
  });
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-1">
      <Icon className="w-4 h-4 text-[#E07B39]" />
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
    </div>
  );
}

export default function EditarEmpreendimentoDialog({ empreendimento, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [cronograma, setCronograma] = useState([]);

  useEffect(() => {
    if (empreendimento && open) {
      setForm({
        nome: empreendimento.nome || '', descricao: empreendimento.descricao || '',
        tipo: empreendimento.tipo || 'vertical', status: empreendimento.status || 'planejamento',
        ativo: empreendimento.ativo !== false,
        endereco: empreendimento.endereco || '', cidade: empreendimento.cidade || '',
        estado: empreendimento.estado || '', cep: empreendimento.cep || '',
        valor_terreno: empreendimento.valor_terreno || '',
        custo_m2: empreendimento.custo_m2 || '', custo_mao_obra_m2: empreendimento.custo_mao_obra_m2 || '',
        metragem_construir: empreendimento.metragem_construir || '',
        aliquota_imposto_vendas: empreendimento.aliquota_imposto_vendas || '',
        num_unidades: empreendimento.num_unidades || '',
        prazo_obra_meses: empreendimento.prazo_obra_meses || '',
        prazo_vendas_meses: empreendimento.prazo_vendas_meses || '',
        data_compra_terreno: empreendimento.data_compra_terreno?.split('T')[0] || '',
        data_inicio: empreendimento.data_inicio?.split('T')[0] || '',
        data_prevista_entrega: empreendimento.data_prevista_entrega?.split('T')[0] || '',
      });
      base44.entities.CronogramaObra.filter({ empreendimento_id: empreendimento.id }, 'mes_numero', 100).then(data => {
        if (data.length > 0) {
          setCronograma(data.map(c => {
            const [y, m] = (c.mes_referencia || '').split('-');
            const d = y && m ? new Date(y, parseInt(m) - 1, 1) : null;
            return {
              mes_numero: c.mes_numero,
              mes_referencia: c.mes_referencia || '',
              mes_label: d ? d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }) : `Mês ${c.mes_numero}`,
              percentual: c.percentual_previsto || ''
            };
          }));
        } else {
          const n = Number(empreendimento.prazo_obra_meses) || 0;
          const inicio = empreendimento.data_inicio?.split('T')[0] || '';
          if (n > 0 && inicio) {
            const dist = (100 / n).toFixed(2);
            setCronograma(generateCronograma(n, inicio).map(c => ({ ...c, percentual: dist })));
          } else {
            setCronograma([]);
          }
        }
      });
    }
  }, [empreendimento, open]);

  const upd = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const regenCronograma = (n, inicio) => {
    if (n > 0 && inicio) {
      const dist = (100 / n).toFixed(2);
      setCronograma(generateCronograma(n, inicio).map(c => ({ ...c, percentual: dist })));
    } else {
      setCronograma([]);
    }
  };
  const handlePrazoObra = (meses) => { upd('prazo_obra_meses', meses); regenCronograma(Number(meses) || 0, form.data_inicio); };
  const handleDataInicio = (date) => { upd('data_inicio', date); regenCronograma(Number(form.prazo_obra_meses) || 0, date); };
  const updateCronograma = (idx, value) => setCronograma(prev => prev.map((c, i) => i === idx ? { ...c, percentual: value } : c));
  const orcamentoCalc = (Number(form.custo_m2) || 0) * (Number(form.metragem_construir) || 0);

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.Empreendimento.update(empreendimento.id, {
        nome: form.nome, descricao: form.descricao, tipo: form.tipo, status: form.status, ativo: form.ativo,
        endereco: form.endereco, cidade: form.cidade, estado: form.estado, cep: form.cep,
        valor_terreno: Number(form.valor_terreno) || 0,
        custo_m2: Number(form.custo_m2) || 0, custo_mao_obra_m2: Number(form.custo_mao_obra_m2) || 0,
        metragem_construir: Number(form.metragem_construir) || 0,
        aliquota_imposto_vendas: form.aliquota_imposto_vendas ? Number(form.aliquota_imposto_vendas) : undefined,
        num_unidades: Number(form.num_unidades) || 0,
        prazo_obra_meses: Number(form.prazo_obra_meses) || 0,
        prazo_vendas_meses: Number(form.prazo_vendas_meses) || 0,
        data_compra_terreno: form.data_compra_terreno || undefined,
        data_inicio: form.data_inicio || undefined,
        data_prevista_entrega: form.data_prevista_entrega || undefined,
        orcamento_total_obra: orcamentoCalc,
      });
      await base44.entities.CronogramaObra.deleteMany({ empreendimento_id: empreendimento.id });
      if (cronograma.length > 0) {
        await base44.entities.CronogramaObra.bulkCreate(
          cronograma.map(c => ({
            empresa_id: empreendimento.empresa_id,
            empreendimento_id: empreendimento.id,
            mes_numero: c.mes_numero,
            mes_referencia: c.mes_referencia,
            percentual_previsto: Number(c.percentual) || 0,
            valor_previsto: orcamentoCalc * (Number(c.percentual) || 0) / 100
          }))
        );
      }
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      alert('Erro ao salvar: ' + (e.message || 'desconhecido'));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Editar Projeto</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <SectionHeader icon={Building2} title="Dados Gerais" />
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><Label>Nome do Projeto *</Label><Input value={form.nome || ''} onChange={e => upd('nome', e.target.value)} /></div>
              <div><Label>Tipo</Label><Select value={form.tipo || 'vertical'} onValueChange={v => upd('tipo', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="vertical">Vertical</SelectItem><SelectItem value="loteamento">Loteamento</SelectItem><SelectItem value="misto">Misto</SelectItem></SelectContent></Select></div>
              <div><Label>Status</Label><Select value={form.status || 'planejamento'} onValueChange={v => upd('status', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="planejamento">Planejamento</SelectItem><SelectItem value="em_obra">Em Obra</SelectItem><SelectItem value="pronto">Pronto</SelectItem><SelectItem value="entregue">Entregue</SelectItem></SelectContent></Select></div>
              <div className="flex items-center gap-3"><Switch checked={form.ativo} onCheckedChange={v => upd('ativo', v)} /><Label className="text-sm cursor-pointer">Projeto Ativo</Label></div>
              <div className="col-span-2"><Label>Descrição</Label><Textarea rows={2} value={form.descricao || ''} onChange={e => upd('descricao', e.target.value)} /></div>
            </div>
          </div>
          <div>
            <SectionHeader icon={MapPin} title="Endereço" />
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><Label>Nome da Rua</Label><Input value={form.endereco || ''} onChange={e => upd('endereco', e.target.value)} /></div>
              <div><Label>Cidade</Label><Input value={form.cidade || ''} onChange={e => upd('cidade', e.target.value)} /></div>
              <div><Label>Estado</Label><Input value={form.estado || ''} onChange={e => upd('estado', e.target.value)} /></div>
              <div><Label>CEP</Label><Input value={form.cep || ''} onChange={e => upd('cep', e.target.value)} /></div>
            </div>
          </div>
          <div>
            <SectionHeader icon={Landmark} title="Terreno" />
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Valor do Terreno (R$)</Label><MoneyInput value={form.valor_terreno} onChange={v => upd('valor_terreno', v)} /></div>
              <div><Label>Data de Aquisição</Label><Input type="date" value={form.data_compra_terreno || ''} onChange={e => upd('data_compra_terreno', e.target.value)} /></div>
            </div>
            <p className="text-xs text-slate-400 mt-2">O valor do terreno é a primeira despesa do projeto (já realizada).</p>
          </div>
          <div>
            <SectionHeader icon={DollarSign} title="Custos e Metragens" />
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Custo Previsto por m² (R$)</Label><MoneyInput value={form.custo_m2} onChange={v => upd('custo_m2', v)} /></div>
              <div><Label>Custo Mão de Obra por m² (R$)</Label><MoneyInput value={form.custo_mao_obra_m2} onChange={v => upd('custo_mao_obra_m2', v)} /></div>
              <div><Label>Metragem a Construir (m²)</Label><Input type="number" value={form.metragem_construir || ''} onChange={e => upd('metragem_construir', e.target.value)} /></div>
              <div className="flex items-end"><div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2 w-full"><p className="text-xs text-slate-400">Orçamento Total</p><p className="text-lg font-bold text-[#E07B39]">{formatCurrency(orcamentoCalc)}</p></div></div>
              <div><Label>Alíquota Imposto s/ Vendas (%)</Label><Select value={form.aliquota_imposto_vendas ? String(form.aliquota_imposto_vendas) : ''} onValueChange={v => upd('aliquota_imposto_vendas', v)}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="4">4%</SelectItem><SelectItem value="6">6%</SelectItem></SelectContent></Select></div>
            </div>
          </div>
          <div>
            <SectionHeader icon={CalendarDays} title="Prazos e Unidades" />
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Data de Início</Label><Input type="date" value={form.data_inicio || ''} onChange={e => handleDataInicio(e.target.value)} /></div>
              <div><Label>Previsão de Entrega</Label><Input type="date" value={form.data_prevista_entrega || ''} onChange={e => upd('data_prevista_entrega', e.target.value)} /></div>
              <div><Label>Prazo da Obra (meses)</Label><Input type="number" value={form.prazo_obra_meses || ''} onChange={e => handlePrazoObra(e.target.value)} /></div>
              <div><Label>Prazo p/ Vendas pós-Obra (meses)</Label><Input type="number" value={form.prazo_vendas_meses || ''} onChange={e => upd('prazo_vendas_meses', e.target.value)} /></div>
              <div><Label>Número de Unidades</Label><Input type="number" value={form.num_unidades || ''} onChange={e => upd('num_unidades', e.target.value)} /></div>
            </div>
          </div>
          {cronograma.length > 0 && (
            <div>
              <SectionHeader icon={ClipboardList} title="Cronograma de Execução" />
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">Percentuais por Mês</span>
                  <span className={`ml-auto text-xs font-medium ${Math.abs(cronograma.reduce((s, c) => s + (Number(c.percentual) || 0), 0) - 100) < 0.01 ? 'text-green-600' : 'text-amber-600'}`}>
                    Total: {cronograma.reduce((s, c) => s + (Number(c.percentual) || 0), 0).toFixed(2)}%
                  </span>
                </div>
                <div className="max-h-[250px] overflow-y-auto">
                  {cronograma.map((c, i) => (
                    <div key={i} className="grid grid-cols-12 gap-3 items-center px-4 py-2 border-b border-slate-50 last:border-0">
                      <div className="col-span-1 text-xs text-slate-400">Mês {c.mes_numero}</div>
                      <div className="col-span-4 text-sm text-slate-600 capitalize">{c.mes_label}</div>
                      <div className="col-span-3">
                        <Input type="number" value={c.percentual} onChange={e => updateCronograma(i, e.target.value)} placeholder="0" className="h-8" />
                      </div>
                      <div className="col-span-1 text-xs text-slate-400">%</div>
                      <div className="col-span-3 text-sm text-slate-500 text-right tabular-nums">
                        {formatCurrency(orcamentoCalc * (Number(c.percentual) || 0) / 100)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">{saving ? 'Salvando...' : 'Salvar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}