import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Save, Building2, MapPin, DollarSign, Home, CalendarDays, ClipboardList, Landmark } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import UnidadeCard from '@/components/empreendimentos/UnidadeCard';
import MoneyInput from '@/components/ui/money-input';

const emptyUnit = () => ({
  identificacao: '', andar: '', metragem_privativa: '', garagem: '',
  area_comum: '', metragem_total: '', posicao: ''
});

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
    <div className="flex items-center gap-2 mb-4">
      <Icon className="w-5 h-5 text-[#E07B39]" />
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
    </div>
  );
}

export default function NovoEmpreendimento() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nome: '', descricao: '', tipo: 'vertical', status: 'planejamento', ativo: true,
    endereco: '', cidade: '', estado: '', cep: '',
    valor_terreno: '',
    custo_m2: '', custo_mao_obra_m2: '', metragem_construir: '',
    aliquota_imposto_vendas: '',
    num_unidades: 0, prazo_obra_meses: '', prazo_vendas_meses: '',
    data_compra_terreno: '', data_inicio: '', data_prevista_entrega: ''
  });
  const [unidades, setUnidades] = useState([]);
  const [cronograma, setCronograma] = useState([]);

  const orcamentoCalc = useMemo(() => {
    return (Number(form.custo_m2) || 0) * (Number(form.metragem_construir) || 0);
  }, [form.custo_m2, form.metragem_construir]);

  const cronogramaTotal = useMemo(() => {
    return cronograma.reduce((s, c) => s + (Number(c.percentual) || 0), 0);
  }, [cronograma]);

  const upd = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const handleNumUnidades = (n) => {
    const num = Math.max(0, Math.min(500, Number(n) || 0));
    upd('num_unidades', num);
    setUnidades(prev => {
      if (num > prev.length) {
        return [...prev, ...Array.from({ length: num - prev.length }, () => emptyUnit())];
      }
      return prev.slice(0, num);
    });
  };

  const updateUnidade = (idx, data) => {
    setUnidades(prev => prev.map((u, i) => i === idx ? data : u));
  };
  const removeUnidade = (idx) => {
    setUnidades(prev => prev.filter((_, i) => i !== idx));
    upd('num_unidades', unidades.length - 1);
  };

  const handlePrazoObra = (meses) => upd('prazo_obra_meses', meses);
  const handleDataInicio = (date) => upd('data_inicio', date);
  const updateCronograma = (idx, value) => {
    setCronograma(prev => prev.map((c, i) => i === idx ? { ...c, percentual: value } : c));
  };

  useEffect(() => {
    const n = Number(form.prazo_obra_meses) || 0;
    if (n > 0 && form.data_inicio) {
      const distribuido = (100 / n).toFixed(2);
      setCronograma(generateCronograma(n, form.data_inicio).map(c => ({ ...c, percentual: distribuido })));
    } else {
      setCronograma([]);
    }
  }, [form.prazo_obra_meses, form.data_inicio]);

  const handleSave = async () => {
    if (!form.nome.trim()) { alert('Informe o nome do projeto.'); return; }
    setSaving(true);
    try {
      // Busca o usuário atual para usar a empresa correta (evita contexto em cache desatualizado)
      const me = await base44.auth.me();
      const empresa_id = me?.empresa_id;
      if (!empresa_id) {
        alert('Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo antes de cadastrar dados.');
        setSaving(false);
        return;
      }

      const emp = await base44.entities.Empreendimento.create({
        empresa_id,
        nome: form.nome, descricao: form.descricao, tipo: form.tipo, status: form.status,
        ativo: form.ativo, endereco: form.endereco, cidade: form.cidade, estado: form.estado, cep: form.cep,
        valor_terreno: Number(form.valor_terreno) || 0,
        custo_m2: Number(form.custo_m2) || 0, custo_mao_obra_m2: Number(form.custo_mao_obra_m2) || 0,
        metragem_construir: Number(form.metragem_construir) || 0,
        num_unidades: Number(form.num_unidades) || 0,
        prazo_obra_meses: Number(form.prazo_obra_meses) || 0,
        prazo_vendas_meses: Number(form.prazo_vendas_meses) || 0,
        data_compra_terreno: form.data_compra_terreno || undefined,
        data_inicio: form.data_inicio || undefined,
        data_prevista_entrega: form.data_prevista_entrega || undefined,
        orcamento_total_obra: orcamentoCalc,
        aliquota_imposto_vendas: form.aliquota_imposto_vendas ? Number(form.aliquota_imposto_vendas) : undefined
      });

      let blocoId = null;
      if (unidades.length > 0) {
        const bloco = await base44.entities.Bloco.create({
          empresa_id, empreendimento_id: emp.id, nome: 'Bloco Único', tipo: 'bloco'
        });
        blocoId = bloco.id;
        await base44.entities.Unidade.bulkCreate(
          unidades.map(u => ({
            empresa_id, empreendimento_id: emp.id, bloco_id: blocoId, tipo: 'apartamento',
            numero: u.identificacao, andar: u.andar, status: 'disponivel',
            metragem_privativa: Number(u.metragem_privativa) || 0,
            garagem: u.garagem, area_comum: Number(u.area_comum) || 0,
            metragem_total: Number(u.metragem_total) || 0,
            metragem: Number(u.metragem_total) || 0, posicao: u.posicao
          }))
        );
      }

      if (cronograma.length > 0) {
        await base44.entities.CronogramaObra.bulkCreate(
          cronograma.map(c => ({
            empresa_id, empreendimento_id: emp.id, mes_numero: c.mes_numero,
            mes_referencia: c.mes_referencia,
            percentual_previsto: Number(c.percentual) || 0,
            valor_previsto: orcamentoCalc * (Number(c.percentual) || 0) / 100
          }))
        );
      }

      navigate(`/empreendimentos/${emp.id}`);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar: ' + (e.message || 'desconhecido'));
    }
    setSaving(false);
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <Link to="/empreendimentos" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#E07B39] mb-4">
        <ArrowLeft className="w-4 h-4" /> Empreendimentos
      </Link>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Novo Empreendimento</h1>

      {/* Section 1: Dados Gerais */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={Building2} title="Dados Gerais" />
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label>Nome do Projeto *</Label>
            <Input value={form.nome} onChange={e => upd('nome', e.target.value)} placeholder="Ex: Residencial Vista Verde" />
          </div>
          <div>
            <Label>Tipo</Label>
            <Select value={form.tipo} onValueChange={v => upd('tipo', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="vertical">Vertical</SelectItem>
                <SelectItem value="loteamento">Loteamento</SelectItem>
                <SelectItem value="misto">Misto</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => upd('status', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="planejamento">Planejamento</SelectItem>
                <SelectItem value="em_obra">Em Obra</SelectItem>
                <SelectItem value="pronto">Pronto</SelectItem>
                <SelectItem value="entregue">Entregue</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Switch checked={form.ativo} onCheckedChange={v => upd('ativo', v)} />
            <Label className="text-sm cursor-pointer">Projeto Ativo</Label>
          </div>
          <div className="col-span-2">
            <Label>Descrição</Label>
            <Textarea rows={2} value={form.descricao} onChange={e => upd('descricao', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Section 2: Endereço */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={MapPin} title="Endereço" />
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label>Nome da Rua</Label>
            <Input value={form.endereco} onChange={e => upd('endereco', e.target.value)} placeholder="Rua, número, bairro" />
          </div>
          <div><Label>Cidade</Label><Input value={form.cidade} onChange={e => upd('cidade', e.target.value)} /></div>
          <div><Label>Estado</Label><Input value={form.estado} onChange={e => upd('estado', e.target.value)} placeholder="Ex: SP" /></div>
          <div><Label>CEP</Label><Input value={form.cep} onChange={e => upd('cep', e.target.value)} /></div>
        </div>
      </div>

      {/* Section 2.5: Terreno */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={Landmark} title="Terreno" />
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Valor do Terreno (R$)</Label><MoneyInput value={form.valor_terreno} onChange={v => upd('valor_terreno', v)} /></div>
          <div><Label>Data de Aquisição</Label><Input type="date" value={form.data_compra_terreno} onChange={e => upd('data_compra_terreno', e.target.value)} /></div>
        </div>
        <p className="text-xs text-slate-400 mt-2">O valor do terreno é a primeira despesa do empreendimento (já realizada).</p>
      </div>

      {/* Section 3: Custos e Metragens */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={DollarSign} title="Custos e Metragens" />
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Custo Previsto por m² (R$)</Label><MoneyInput value={form.custo_m2} onChange={v => upd('custo_m2', v)} /></div>
          <div><Label>Custo Mão de Obra por m² (R$)</Label><MoneyInput value={form.custo_mao_obra_m2} onChange={v => upd('custo_mao_obra_m2', v)} /></div>
          <div><Label>Metragem a Construir (m²)</Label><Input type="number" value={form.metragem_construir} onChange={e => upd('metragem_construir', e.target.value)} /></div>
          <div className="flex items-end">
            <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2 w-full">
              <p className="text-xs text-slate-400">Orçamento Total Calculado</p>
              <p className="text-lg font-bold text-[#E07B39]">{formatCurrency(orcamentoCalc)}</p>
            </div>
          </div>
          <div>
            <Label>Alíquota de Imposto sobre Vendas (%)</Label>
            <Select value={form.aliquota_imposto_vendas} onValueChange={v => upd('aliquota_imposto_vendas', v)}>
              <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="4">4%</SelectItem>
                <SelectItem value="6">6%</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-400 mt-1">Aplicado sobre o valor dos imóveis vendidos no DRE</p>
          </div>
        </div>
      </div>

      {/* Section 4: Unidades */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={Home} title="Unidades" />
        <div className="mb-4">
          <Label>Número de Unidades</Label>
          <Input type="number" min="0" max="500" value={form.num_unidades || ''} onChange={e => handleNumUnidades(e.target.value)} placeholder="Defina o número de unidades" className="max-w-xs" />
        </div>
        {unidades.length > 0 && (
          <div className="space-y-3">
            {unidades.map((u, i) => (
              <UnidadeCard key={i} index={i} unidade={u} onChange={d => updateUnidade(i, d)} onRemove={() => removeUnidade(i)} />
            ))}
          </div>
        )}
      </div>

      {/* Section 5: Prazos e Cronograma */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={CalendarDays} title="Prazos e Cronograma da Obra" />
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div><Label>Data de Início da Obra</Label><Input type="date" value={form.data_inicio} onChange={e => handleDataInicio(e.target.value)} /></div>
          <div><Label>Prazo da Obra (meses)</Label><Input type="number" value={form.prazo_obra_meses} onChange={e => handlePrazoObra(e.target.value)} placeholder="Ex: 18" /></div>
          <div><Label>Prazo p/ Vendas pós-Obra (meses)</Label><Input type="number" value={form.prazo_vendas_meses} onChange={e => upd('prazo_vendas_meses', e.target.value)} placeholder="Ex: 12" /></div>
          <div><Label>Previsão de Entrega</Label><Input type="date" value={form.data_prevista_entrega} onChange={e => upd('data_prevista_entrega', e.target.value)} /></div>
        </div>

        {cronograma.length > 0 && (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#E07B39]" />
              <span className="text-sm font-medium text-slate-700">Cronograma de Execução</span>
              <span className={`ml-auto text-xs font-medium ${Math.abs(cronogramaTotal - 100) < 0.01 ? 'text-green-600' : 'text-amber-600'}`}>
                Total: {cronogramaTotal.toFixed(2)}% {Math.abs(cronogramaTotal - 100) < 0.01 ? '✓' : '(deve somar 100%)'}
              </span>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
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
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate('/empreendimentos')} disabled={saving}>Cancelar</Button>
        <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
          {saving ? 'Salvando...' : 'Salvar Empreendimento'}
        </Button>
      </div>
    </div>
  );
}