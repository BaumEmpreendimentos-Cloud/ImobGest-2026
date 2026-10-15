import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Save, Building2, MapPin, DollarSign, Home, CalendarDays, ClipboardList, Landmark, KeyRound } from 'lucide-react';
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
    data_compra_terreno: '', data_inicio: '', data_prevista_entrega: '',
    categoria_projeto: 'construcao',
    aluguel_tipo_bem: 'imovel',
    aluguel_preco_aquisicao: '', aluguel_valor_bem: '', aluguel_custo_itbi_cartorio: '', aluguel_custo_reforma_mobilia: '', aluguel_custo_corretagem: '',
    aluguel_aluguel_mensal_referencia: '',
    aluguel_financiado: false, aluguel_valor_financiado: '', aluguel_saldo_devedor_atual: '',
    aluguel_iptu_repassado: false, aluguel_iptu_anual: '',
    aluguel_tem_condominio: false,
    aluguel_tem_taxa_administracao: false, aluguel_taxa_administracao_pct: '',
    aluguel_tem_seguro: false, aluguel_seguro_anual: '',
    aluguel_tem_reserva_manutencao: false, aluguel_reserva_manutencao_pct: ''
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

      const isAluguel = form.categoria_projeto === 'aluguel';
      const capitalInicialAluguel = (Number(form.aluguel_preco_aquisicao) || 0)
        + (Number(form.aluguel_custo_itbi_cartorio) || 0)
        + (Number(form.aluguel_custo_reforma_mobilia) || 0)
        + (Number(form.aluguel_custo_corretagem) || 0);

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
        aliquota_imposto_vendas: form.aliquota_imposto_vendas ? Number(form.aliquota_imposto_vendas) : undefined,
        categoria_projeto: form.categoria_projeto,
        aluguel_tipo_bem: isAluguel ? form.aluguel_tipo_bem : undefined,
        aluguel_preco_aquisicao: isAluguel ? (Number(form.aluguel_preco_aquisicao) || 0) : undefined,
        aluguel_valor_bem: isAluguel ? (Number(form.aluguel_valor_bem) || 0) : undefined,
        aluguel_custo_itbi_cartorio: isAluguel ? (Number(form.aluguel_custo_itbi_cartorio) || 0) : undefined,
        aluguel_custo_reforma_mobilia: isAluguel ? (Number(form.aluguel_custo_reforma_mobilia) || 0) : undefined,
        aluguel_custo_corretagem: isAluguel ? (Number(form.aluguel_custo_corretagem) || 0) : undefined,
        aluguel_aluguel_mensal_referencia: isAluguel ? (Number(form.aluguel_aluguel_mensal_referencia) || 0) : undefined,
        aluguel_financiado: isAluguel ? form.aluguel_financiado : undefined,
        aluguel_valor_financiado: isAluguel && form.aluguel_financiado ? (Number(form.aluguel_valor_financiado) || 0) : undefined,
        aluguel_saldo_devedor_atual: isAluguel && form.aluguel_financiado ? (Number(form.aluguel_saldo_devedor_atual) || Number(form.aluguel_valor_financiado) || 0) : undefined,
        aluguel_iptu_repassado: isAluguel ? form.aluguel_iptu_repassado : undefined,
        aluguel_iptu_anual: isAluguel && !form.aluguel_iptu_repassado ? (Number(form.aluguel_iptu_anual) || 0) : undefined,
        aluguel_tem_condominio: isAluguel ? form.aluguel_tem_condominio : undefined,
        aluguel_tem_taxa_administracao: isAluguel ? form.aluguel_tem_taxa_administracao : undefined,
        aluguel_taxa_administracao_pct: isAluguel && form.aluguel_tem_taxa_administracao ? (Number(form.aluguel_taxa_administracao_pct) || 0) : undefined,
        aluguel_tem_seguro: isAluguel ? form.aluguel_tem_seguro : undefined,
        aluguel_seguro_anual: isAluguel && form.aluguel_tem_seguro ? (Number(form.aluguel_seguro_anual) || 0) : undefined,
        aluguel_tem_reserva_manutencao: isAluguel ? form.aluguel_tem_reserva_manutencao : undefined,
        aluguel_reserva_manutencao_pct: isAluguel && form.aluguel_tem_reserva_manutencao ? (Number(form.aluguel_reserva_manutencao_pct) || 0) : undefined
      });

      // Se for projeto de aluguel, cria o bem patrimonial vinculado
      // valor_mercado = valor do bem (mercado); valor_liquido = valor do bem - saldo devedor
      if (isAluguel && (Number(form.aluguel_valor_bem) || 0) > 0) {
        const mesRef = new Date().toISOString().slice(0, 7);
        const valorBem = Number(form.aluguel_valor_bem) || 0;
        const dividaInicial = form.aluguel_financiado ? (Number(form.aluguel_saldo_devedor_atual) || Number(form.aluguel_valor_financiado) || 0) : 0;
        const bem = await base44.entities.BemPatrimonial.create({
          empresa_id,
          pessoa: 'juridica',
          tipo: form.aluguel_tipo_bem || 'imovel',
          nome: form.nome,
          mes_referencia: mesRef,
          valor_mercado: valorBem,
          dividas_vinculadas: dividaInicial,
          valor_liquido: valorBem - dividaInicial,
          ativo: true,
          empreendimento_id: emp.id,
          comentarios: `[AUTO-ALUGUEL:${emp.id}]`
        });
        await base44.entities.Empreendimento.update(emp.id, { aluguel_bem_patrimonial_id: bem.id });
      }

      let blocoId = null;
      if (!isAluguel && unidades.length > 0) {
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

      if (!isAluguel && cronograma.length > 0) {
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
        <ArrowLeft className="w-4 h-4" /> Projetos
      </Link>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Novo Projeto</h1>

      {/* Section 1: Dados Gerais */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={Building2} title="Dados Gerais" />
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label>Nome do Projeto *</Label>
            <Input value={form.nome} onChange={e => upd('nome', e.target.value)} placeholder="Ex: Residencial Vista Verde" />
          </div>
          <div className="col-span-2">
            <Label>Categoria do Projeto *</Label>
            <Select value={form.categoria_projeto} onValueChange={v => upd('categoria_projeto', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="construcao">Construção</SelectItem>
                <SelectItem value="aluguel">Aluguel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.categoria_projeto === 'construcao' && (
            <>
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
            </>
          )}
          {form.categoria_projeto === 'aluguel' && (
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => upd('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planejamento">Planejamento</SelectItem>
                  <SelectItem value="pronto">Pronto (Em Locação)</SelectItem>
                  <SelectItem value="entregue">Entregue (Alugado)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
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

      {/* Section: Aluguel — Aquisição e Premissas */}
      {form.categoria_projeto === 'aluguel' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
          <SectionHeader icon={KeyRound} title="Aquisição e Premissas do Aluguel" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Tipo do Bem</Label>
              <Select value={form.aluguel_tipo_bem} onValueChange={v => upd('aluguel_tipo_bem', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="imovel">Imóvel</SelectItem>
                  <SelectItem value="movel">Móvel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Preço de Aquisição (R$)</Label>
              <MoneyInput value={form.aluguel_preco_aquisicao} onChange={v => upd('aluguel_preco_aquisicao', v)} />
            </div>
            <div>
              <Label>Valor do Bem / Mercado (R$)</Label>
              <MoneyInput value={form.aluguel_valor_bem} onChange={v => upd('aluguel_valor_bem', v)} />
            </div>
            <div><Label>ITBI + Cartório/Escritura (R$)</Label><MoneyInput value={form.aluguel_custo_itbi_cartorio} onChange={v => upd('aluguel_custo_itbi_cartorio', v)} /></div>
            <div><Label>Reformas, Pinturas e Mobília (R$)</Label><MoneyInput value={form.aluguel_custo_reforma_mobilia} onChange={v => upd('aluguel_custo_reforma_mobilia', v)} /></div>
            <div><Label>Taxas de Corretagem (R$)</Label><MoneyInput value={form.aluguel_custo_corretagem} onChange={v => upd('aluguel_custo_corretagem', v)} /></div>
            <div><Label>Aluguel Mensal de Referência (R$)</Label><MoneyInput value={form.aluguel_aluguel_mensal_referencia} onChange={v => upd('aluguel_aluguel_mensal_referencia', v)} /></div>

            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
              <p className="text-xs font-medium text-slate-500 mb-3">Financiamento</p>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_financiado} onCheckedChange={v => upd('aluguel_financiado', v)} />
              <Label className="text-sm cursor-pointer">Imóvel foi financiado</Label>
            </div>
            {form.aluguel_financiado && (
              <>
                <div><Label>Valor Financiado (R$)</Label><MoneyInput value={form.aluguel_valor_financiado} onChange={v => upd('aluguel_valor_financiado', v)} /></div>
                <div><Label>Saldo Devedor Atual (R$)</Label><MoneyInput value={form.aluguel_saldo_devedor_atual} onChange={v => upd('aluguel_saldo_devedor_atual', v)} /></div>
              </>
            )}

            <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
              <p className="text-xs font-medium text-slate-500 mb-3">Premissas de Despesas</p>
            </div>

            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_iptu_repassado} onCheckedChange={v => upd('aluguel_iptu_repassado', v)} />
              <Label className="text-sm cursor-pointer">IPTU repassado ao inquilino</Label>
            </div>
            {!form.aluguel_iptu_repassado && (
              <div><Label>IPTU Anual (R$)</Label><MoneyInput value={form.aluguel_iptu_anual} onChange={v => upd('aluguel_iptu_anual', v)} /></div>
            )}
            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_tem_condominio} onCheckedChange={v => upd('aluguel_tem_condominio', v)} />
              <Label className="text-sm cursor-pointer">Há condomínio a pagar</Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_tem_taxa_administracao} onCheckedChange={v => upd('aluguel_tem_taxa_administracao', v)} />
              <Label className="text-sm cursor-pointer">Há taxa de administração</Label>
            </div>
            {form.aluguel_tem_taxa_administracao && (
              <div><Label>Taxa de Administração (%)</Label><Input type="number" step="0.01" value={form.aluguel_taxa_administracao_pct} onChange={e => upd('aluguel_taxa_administracao_pct', e.target.value)} placeholder="Ex: 10" /></div>
            )}
            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_tem_seguro} onCheckedChange={v => upd('aluguel_tem_seguro', v)} />
              <Label className="text-sm cursor-pointer">Há seguro do imóvel</Label>
            </div>
            {form.aluguel_tem_seguro && (
              <div><Label>Seguro Anual (R$)</Label><MoneyInput value={form.aluguel_seguro_anual} onChange={v => upd('aluguel_seguro_anual', v)} /></div>
            )}
            <div className="flex items-center gap-3">
              <Switch checked={form.aluguel_tem_reserva_manutencao} onCheckedChange={v => upd('aluguel_tem_reserva_manutencao', v)} />
              <Label className="text-sm cursor-pointer">Há reserva para manutenção</Label>
            </div>
            {form.aluguel_tem_reserva_manutencao && (
              <div><Label>Reserva para Manutenção (%)</Label><Input type="number" step="0.01" value={form.aluguel_reserva_manutencao_pct} onChange={e => upd('aluguel_reserva_manutencao_pct', e.target.value)} placeholder="Ex: 5" /></div>
            )}
          </div>
        </div>
      )}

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
      {form.categoria_projeto === 'construcao' && (
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <SectionHeader icon={Landmark} title="Terreno" />
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Valor do Terreno (R$)</Label><MoneyInput value={form.valor_terreno} onChange={v => upd('valor_terreno', v)} /></div>
          <div><Label>Data de Aquisição</Label><Input type="date" value={form.data_compra_terreno} onChange={e => upd('data_compra_terreno', e.target.value)} /></div>
        </div>
        <p className="text-xs text-slate-400 mt-2">O valor do terreno é a primeira despesa do projeto (já realizada).</p>
      </div>
      )}

      {/* Section 3: Custos e Metragens */}
      {form.categoria_projeto === 'construcao' && (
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
      )}

      {/* Section 4: Unidades */}
      {form.categoria_projeto === 'construcao' && (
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
      )}

      {/* Section 5: Prazos e Cronograma */}
      {form.categoria_projeto === 'construcao' && (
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
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate('/empreendimentos')} disabled={saving}>Cancelar</Button>
        <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
          {saving ? 'Salvando...' : 'Salvar Projeto'}
        </Button>
      </div>
    </div>
  );
}