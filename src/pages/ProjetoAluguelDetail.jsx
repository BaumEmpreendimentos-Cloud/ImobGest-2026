import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Plus, Building2, TrendingUp, TrendingDown, Wallet, PiggyBank, BarChart3, Trash2, Pencil, Landmark, Settings } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { useToast } from '@/components/ui/use-toast';
import MoneyInput from '@/components/ui/money-input';
import PrintButton from '@/components/PrintButton';
import LancamentoAluguelFormDialog from '@/components/aluguel/LancamentoAluguelFormDialog';
import TipoLancamentoAluguelFormDialog from '@/components/aluguel/TipoLancamentoAluguelFormDialog';
import GerenciarTiposDialog from '@/components/aluguel/GerenciarTiposDialog';

const TIPOS_PADRAO = [
  { nome: 'Aluguel', natureza: 'receita', padrao: true },
  { nome: 'Compra do Imóvel', natureza: 'despesa', padrao: true },
  { nome: 'Entrada do Imóvel', natureza: 'despesa', padrao: true },
  { nome: 'Parcela do Imóvel', natureza: 'despesa', padrao: true },
  { nome: 'Manutenção', natureza: 'despesa', padrao: true },
];

// Dados de exemplo para a primeira renderização
const SAMPLE_LANCAMENTOS = [
  { id: 's1', tipo_nome: 'Compra do Imóvel', natureza: 'despesa', valor: 450000, data: '2025-01-15', comentario: 'Aquisição do imóvel' },
  { id: 's2', tipo_nome: 'Entrada do Imóvel', natureza: 'despesa', valor: 50000, data: '2025-01-10', comentario: 'Entrada paga' },
  { id: 's3', tipo_nome: 'Aluguel', natureza: 'receita', valor: 3000, data: '2025-02-05', comentario: 'Aluguel de fevereiro' },
  { id: 's4', tipo_nome: 'Aluguel', natureza: 'receita', valor: 3000, data: '2025-03-05', comentario: 'Aluguel de março' },
  { id: 's5', tipo_nome: 'Manutenção', natureza: 'despesa', valor: 850, data: '2025-03-20', comentario: 'Reparo hidráulico' },
  { id: 's6', tipo_nome: 'Aluguel', natureza: 'receita', valor: 3200, data: '2025-04-05', comentario: 'Reajuste 6%' },
];

const SAMPLE_PROJETO = {
  nome: 'Edifício Centro — Aluguel',
  aluguel_preco_aquisicao: 450000,
  aluguel_custo_itbi_cartorio: 18000,
  aluguel_custo_reforma_mobilia: 25000,
  aluguel_custo_corretagem: 13500,
  aluguel_aluguel_mensal_referencia: 3200,
};

function monthKeyFromDate(dateStr) {
  if (!dateStr) return '';
  return String(dateStr).slice(0, 7); // YYYY-MM
}

function monthLabel(key) {
  if (!key) return '-';
  const [y, m] = key.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${nomes[Number(m) - 1] || ''}/${y}`;
}

export default function ProjetoAluguelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const printRef = useRef(null);

  const [projeto, setProjeto] = useState(SAMPLE_PROJETO);
  const [lancamentos, setLancamentos] = useState(SAMPLE_LANCAMENTOS);
  const [tipos, setTipos] = useState(TIPOS_PADRAO);
  const [loading, setLoading] = useState(true);
  const [lancDialogOpen, setLancDialogOpen] = useState(false);
  const [tipoDialogOpen, setTipoDialogOpen] = useState(false);
  const [gerenciarTiposOpen, setGerenciarTiposOpen] = useState(false);
  const [editTipo, setEditTipo] = useState(null);
  const [editLanc, setEditLanc] = useState(null);
  const [taxas, setTaxas] = useState({ cdi: '', tesouro_selic: '', cdb: '', fii: '' });
  const [saldoDevedor, setSaldoDevedor] = useState('');
  const [salvandoSaldo, setSalvandoSaldo] = useState(false);

  // Valor do bem (mercado) — campo separado do capital inicial
  const valorBem = useMemo(() => {
    return Number(projeto.aluguel_valor_bem) || Number(projeto.aluguel_preco_aquisicao) || 0;
  }, [projeto]);

  // Agregação por mês
  const porMes = useMemo(() => {
    const map = {};
    (lancamentos || []).forEach(l => {
      const mk = monthKeyFromDate(l.data);
      if (!mk) return;
      if (!map[mk]) map[mk] = { mes: mk, despesas: 0, receitas: 0 };
      if (l.natureza === 'receita') map[mk].receitas += Number(l.valor) || 0;
      else map[mk].despesas += Number(l.valor) || 0;
    });
    return Object.values(map).sort((a, b) => a.mes.localeCompare(b.mes));
  }, [lancamentos]);

  // Todos os meses disponíveis (mais recentes primeiro)
  const todosMeses = useMemo(() => {
    return [...porMes].sort((a, b) => b.mes.localeCompare(a.mes)).map(m => m.mes);
  }, [porMes]);

  // Seleção de meses — null = padrão (últimos 6 meses)
  const [mesesDemostrativo, setMesesDemostrativo] = useState(null);
  const [mesesLancamentos, setMesesLancamentos] = useState(null);
  const mesesDemoEfetivos = useMemo(() => mesesDemostrativo === null ? todosMeses.slice(0, 6) : mesesDemostrativo, [mesesDemostrativo, todosMeses]);
  const mesesLancEfetivos = useMemo(() => mesesLancamentos === null ? todosMeses.slice(0, 6) : mesesLancamentos, [mesesLancamentos, todosMeses]);

  // Demonstrativo mensal filtrado (mais recentes primeiro)
  const porMesFiltrado = useMemo(() => {
    return [...porMes].filter(m => mesesDemoEfetivos.includes(m.mes)).sort((a, b) => b.mes.localeCompare(a.mes));
  }, [porMes, mesesDemoEfetivos]);

  const totaisFiltrado = useMemo(() => {
    let receitas = 0, despesas = 0;
    porMesFiltrado.forEach(r => { receitas += r.receitas; despesas += r.despesas; });
    return { receitas, despesas, resultado: receitas - despesas };
  }, [porMesFiltrado]);

  // Lançamentos filtrados pelos meses selecionados
  const lancamentosFiltrados = useMemo(() => {
    return (lancamentos || []).filter(l => mesesLancEfetivos.includes(monthKeyFromDate(l.data)));
  }, [lancamentos, mesesLancEfetivos]);

  // Capital Aplicado = saldo líquido investido via lançamentos
  // (total de despesas pagas - total de receitas recebidas)
  const capitalAplicado = useMemo(() => {
    let despesas = 0, receitas = 0;
    (lancamentos || []).forEach(l => {
      if (l.natureza === 'receita') receitas += Number(l.valor) || 0;
      else despesas += Number(l.valor) || 0;
    });
    return despesas - receitas;
  }, [lancamentos]);

  const totais = useMemo(() => {
    let receitas = 0, despesas = 0;
    (lancamentos || []).forEach(l => {
      if (l.natureza === 'receita') receitas += Number(l.valor) || 0;
      else despesas += Number(l.valor) || 0;
    });
    return { receitas, despesas, resultado: receitas - despesas };
  }, [lancamentos]);

  // Receita líquida anual (realizada nos últimos 12 meses ou projetada)
  const receitaLiquidaAnual = useMemo(() => {
    // Soma dos aluguéis dos últimos 12 meses menos despesas dos últimos 12 meses
    const agora = new Date();
    const limite = new Date(agora.getFullYear() - 1, agora.getMonth(), agora.getDate());
    let rec12 = 0, desp12 = 0;
    (lancamentos || []).forEach(l => {
      const d = new Date((l.data || '') + 'T00:00:00');
      if (d >= limite) {
        if (l.natureza === 'receita') rec12 += Number(l.valor) || 0;
        else desp12 += Number(l.valor) || 0;
      }
    });
    const realizada = rec12 - desp12;
    // Se não há 12 meses de histórico, usa projeção: aluguel mensal × 12 - despesas anuais estimadas
    const aluguelMensal = Number(projeto.aluguel_aluguel_mensal_referencia) || 0;
    const despesasAnuaisEstim = (Number(projeto.aluguel_iptu_anual) || 0)
      + (Number(projeto.aluguel_seguro_anual) || 0)
      + (aluguelMensal * 12 * ((Number(projeto.aluguel_taxa_administracao_pct) || 0) / 100))
      + (aluguelMensal * 12 * ((Number(projeto.aluguel_reserva_manutencao_pct) || 0) / 100));
    const projetada = aluguelMensal * 12 - despesasAnuaisEstim;
    return { realizada, projetada, usada: realizada > 0 ? realizada : projetada };
  }, [lancamentos, projeto]);

  const rentabilidadeLiquida = useMemo(() => {
    if (capitalAplicado <= 0) return 0;
    return (receitaLiquidaAnual.usada / capitalAplicado) * 100;
  }, [receitaLiquidaAnual, capitalAplicado]);

  const payback = useMemo(() => {
    if (receitaLiquidaAnual.usada <= 0) return null;
    return capitalAplicado / receitaLiquidaAnual.usada;
  }, [receitaLiquidaAnual, capitalAplicado]);

  // Carrega dados reais
  const carregar = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [emp, lancs, tipCustom] = await Promise.all([
        base44.entities.Empreendimento.get(id).catch(() => null),
        base44.entities.LancamentoAluguel.filter({ empreendimento_id: id }, { sort: '-data', limit: 500 }).catch(() => ({ items: [] })),
        base44.entities.TipoLancamentoAluguel.filter({}, { sort: 'nome', limit: 200 }).catch(() => ({ items: [] })),
      ]);
      if (emp) setProjeto(emp);
      const lancItems = lancs?.items || [];
      setLancamentos(lancItems.length > 0 ? lancItems : SAMPLE_LANCAMENTOS);
      const allTipItems = tipCustom?.items || [];
      // Apenas ativos aparecem na lista; mas todos (inclusive inativos) são usados no dedup
      const tipItems = allTipItems.filter(t => t.ativo !== false).map(t => ({ nome: t.nome, natureza: t.natureza, padrao: false, id: t.id }));
      const allNomesCustom = new Set(allTipItems.map(t => t.nome));
      const defaultsFiltrados = TIPOS_PADRAO.filter(t => !allNomesCustom.has(t.nome));
      setTipos([...defaultsFiltrados, ...tipItems]);
      // Carrega taxas de comparação do projeto
      setTaxas({
        cdi: emp?.aluguel_taxa_cdi || '',
        tesouro_selic: emp?.aluguel_taxa_tesouro_selic || '',
        cdb: emp?.aluguel_taxa_cdb || '',
        fii: emp?.aluguel_taxa_fii || '',
      });
      setSaldoDevedor(emp?.aluguel_saldo_devedor_atual ?? emp?.aluguel_valor_financiado ?? '');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); }, [id]);

  const salvarSaldoDevedor = async () => {
    const valor = Number(saldoDevedor) || 0;
    const hoje = new Date().toISOString().slice(0, 10);
    setSalvandoSaldo(true);
    try {
      await base44.entities.Empreendimento.update(id, { aluguel_saldo_devedor_atual: valor, aluguel_saldo_devedor_data: hoje });
      // Sincroniza com o BemPatrimonial vinculado (dividas + valor_mercado do bem)
      if (projeto.aluguel_bem_patrimonial_id) {
        const bem = await base44.entities.BemPatrimonial.get(projeto.aluguel_bem_patrimonial_id).catch(() => null);
        if (bem) {
          const vmBem = Number(projeto.aluguel_valor_bem) || bem.valor_mercado || 0;
          await base44.entities.BemPatrimonial.update(bem.id, {
            valor_mercado: vmBem,
            dividas_vinculadas: valor,
            valor_liquido: vmBem - valor,
          });
        }
      }
      setProjeto(p => ({ ...p, aluguel_saldo_devedor_atual: valor, aluguel_saldo_devedor_data: hoje }));
      toast({ description: 'Saldo devedor atualizado.' });
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao atualizar saldo: ' + (e.message || '') });
    } finally {
      setSalvandoSaldo(false);
    }
  };

  const salvarTaxas = async (novasTaxas) => {
    try {
      await base44.entities.Empreendimento.update(id, {
        aluguel_taxa_cdi: Number(novasTaxas.cdi) || undefined,
        aluguel_taxa_tesouro_selic: Number(novasTaxas.tesouro_selic) || undefined,
        aluguel_taxa_cdb: Number(novasTaxas.cdb) || undefined,
        aluguel_taxa_fii: Number(novasTaxas.fii) || undefined,
      });
      toast({ description: 'Taxas de comparação atualizadas.' });
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao salvar taxas: ' + (e.message || '') });
    }
  };

  const handleSaveLanc = async (data) => {
    try {
      if (editLanc?.id && !editLanc?.id?.startsWith('s')) {
        await base44.entities.LancamentoAluguel.update(editLanc.id, data);
        toast({ description: 'Lançamento atualizado.' });
      } else {
        const me = await base44.auth.me().catch(() => null);
        const empresa_id = me?.empresa_id;
        if (!empresa_id) {
          toast({ variant: 'destructive', description: 'Seu usuário não está vinculado a uma empresa. Solicite ao gestor o vínculo.' });
          return;
        }
        await base44.entities.LancamentoAluguel.create({ ...data, empreendimento_id: id, empresa_id });
        toast({ description: 'Lançamento criado.' });
      }
      setLancDialogOpen(false);
      setEditLanc(null);
      await carregar();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao salvar: ' + (e.message || '') });
    }
  };

  const handleDeleteLanc = async (lanc) => {
    if (!lanc.id || lanc.id.startsWith('s')) return;
    try {
      await base44.entities.LancamentoAluguel.delete(lanc.id);
      toast({ description: 'Lançamento excluído.' });
      await carregar();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao excluir.' });
    }
  };

  const handleSaveTipo = async (data) => {
    try {
      const me = await base44.auth.me().catch(() => null);
      const empresa_id = me?.empresa_id;
      if (!empresa_id) {
        toast({ variant: 'destructive', description: 'Seu usuário não está vinculado a uma empresa.' });
        return;
      }
      if (editTipo?.id) {
        await base44.entities.TipoLancamentoAluguel.update(editTipo.id, { nome: data.nome, natureza: data.natureza });
        toast({ description: 'Tipo de lançamento atualizado.' });
      } else {
        // Tipo padrão (sem id) ou novo tipo → cria registro no banco
        await base44.entities.TipoLancamentoAluguel.create({ ...data, empresa_id, ativo: true });
        toast({ description: 'Tipo de lançamento criado.' });
      }
      setTipoDialogOpen(false);
      setEditTipo(null);
      await carregar();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao salvar tipo: ' + (e.message || '') });
    }
  };

  const handleDeleteTipo = async (tipo) => {
    try {
      const me = await base44.auth.me().catch(() => null);
      const empresa_id = me?.empresa_id;
      if (!empresa_id) {
        toast({ variant: 'destructive', description: 'Seu usuário não está vinculado a uma empresa.' });
        return;
      }
      if (tipo.id) {
        await base44.entities.TipoLancamentoAluguel.delete(tipo.id);
      } else {
        // Tipo padrão (sem id): cria registro inativo para ocultá-lo
        await base44.entities.TipoLancamentoAluguel.create({ nome: tipo.nome, natureza: tipo.natureza, empresa_id, ativo: false });
      }
      toast({ description: 'Tipo de lançamento excluído.' });
      await carregar();
    } catch (e) {
      toast({ variant: 'destructive', description: 'Erro ao excluir tipo.' });
    }
  };

  const isSample = lancamentos.length > 0 && lancamentos[0]?.id?.startsWith('s');

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-xl bg-[#E07B39] flex items-center justify-center">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{projeto.nome || 'Projeto de Aluguel'}</h1>
            <p className="text-slate-500 text-sm">Medição do Retorno — Projeto de Aluguel</p>
          </div>
        </div>
        <div className="flex gap-2">
          <PrintButton contentRef={printRef} title={projeto.nome || 'Projeto de Aluguel'} subtitle="Medição do Retorno" />
          <Button variant="outline" onClick={() => setGerenciarTiposOpen(true)} title="Gerenciar tipos de lançamento">
            <Settings className="w-4 h-4 mr-1" /> Tipos
          </Button>
          <Button onClick={() => { setEditLanc(null); setLancDialogOpen(true); }} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            <Plus className="w-4 h-4 mr-1" /> Novo Lançamento
          </Button>
        </div>
      </div>

      {isSample && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 mb-4 text-sm text-amber-700">
          Exibindo dados de exemplo. Os lançamentos reais aparecerão ao criar o projeto e cadastrar lançamentos.
        </div>
      )}

      <div ref={printRef}>
        {/* Totalizadores */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4 text-slate-400" />
              <p className="text-xs text-slate-500">Valor do Bem</p>
            </div>
            <p className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(valorBem)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Wallet className="w-4 h-4 text-slate-400" />
              <p className="text-xs text-slate-500">Capital Aplicado</p>
            </div>
            <p className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(capitalAplicado)}</p>
          </div>
          <div className="bg-green-50 rounded-xl border border-green-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <p className="text-xs text-green-700">Total Receitas</p>
            </div>
            <p className="text-lg font-bold text-green-700 tabular-nums">{formatCurrency(totais.receitas)}</p>
          </div>
          <div className="bg-red-50 rounded-xl border border-red-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="w-4 h-4 text-red-600" />
              <p className="text-xs text-red-700">Total Despesas</p>
            </div>
            <p className="text-lg font-bold text-red-700 tabular-nums">{formatCurrency(totais.despesas)}</p>
          </div>
          <div className={`rounded-xl border p-4 ${totais.resultado >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
            <div className="flex items-center gap-2 mb-1">
              <PiggyBank className={`w-4 h-4 ${totais.resultado >= 0 ? 'text-emerald-600' : 'text-rose-600'}`} />
              <p className={`text-xs ${totais.resultado >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>Resultado Acumulado</p>
            </div>
            <p className={`text-lg font-bold tabular-nums ${totais.resultado >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatCurrency(totais.resultado)}</p>
          </div>
        </div>

        {/* Financiamento */}
        {projeto.aluguel_financiado && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Landmark className="w-5 h-5 text-[#1B3A5C]" />
              <h2 className="text-base font-semibold text-slate-800">Financiamento do Imóvel</h2>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">Valor Financiado</p>
                <p className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(projeto.aluguel_valor_financiado)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Saldo Devedor Atual</p>
                <div className="flex items-center gap-2">
                  <MoneyInput value={saldoDevedor} onChange={setSaldoDevedor} />
                  <Button size="sm" onClick={salvarSaldoDevedor} disabled={salvandoSaldo} className="bg-[#1B3A5C] hover:bg-[#152d47] text-white shrink-0">
                    Atualizar
                  </Button>
                </div>
                {projeto.aluguel_saldo_devedor_data && (
                  <p className="text-[11px] text-slate-400 mt-1">Última atualização: {formatDate(projeto.aluguel_saldo_devedor_data)}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Valor Líquido (Bem - Dívida)</p>
                <p className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(valorBem - (Number(saldoDevedor) || 0))}</p>
                <p className="text-[11px] text-slate-400 mt-1">Reflete no campo "Dívidas" da Gestão Patrimonial</p>
              </div>
            </div>
          </div>
        )}

        {/* Rentabilidade e Payback */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-[#1B3A5C] to-[#2a5380] rounded-xl p-5 text-white">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-5 h-5 text-white/70" />
              <p className="text-white/70 text-sm">Rentabilidade Líquida Anual</p>
            </div>
            <p className="text-3xl font-bold">{rentabilidadeLiquida.toFixed(2)}%</p>
            <p className="text-white/50 text-xs mt-2">
              {receitaLiquidaAnual.usada === receitaLiquidaAnual.realizada ? 'Base: realizada (12 meses)' : 'Base: projetada (premissas)'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-2">
              <PiggyBank className="w-5 h-5 text-slate-400" />
              <p className="text-slate-500 text-sm">Prazo de Retorno (Payback)</p>
            </div>
            <p className="text-3xl font-bold text-slate-800">
              {payback !== null ? `${payback.toFixed(1)} anos` : '—'}
            </p>
            <p className="text-slate-400 text-xs mt-2">Capital aplicado ÷ receita líquida anual</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-slate-400" />
              <p className="text-slate-500 text-sm">Receita Líquida Anual</p>
            </div>
            <p className="text-3xl font-bold text-slate-800 tabular-nums">{formatCurrency(receitaLiquidaAnual.usada)}</p>
            <p className="text-slate-400 text-xs mt-2">
              Realizada: {formatCurrency(receitaLiquidaAnual.realizada)} · Projetada: {formatCurrency(receitaLiquidaAnual.projetada)}
            </p>
          </div>
        </div>

        {/* Comparação com Investimentos */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
          <h2 className="text-base font-semibold text-slate-800 mb-1">Comparação com Investimentos Financeiros</h2>
          <p className="text-xs text-slate-400 mb-4">Informe as taxas anuais atuais para comparar com a rentabilidade líquida do imóvel ({rentabilidadeLiquida.toFixed(2)}% a.a.)</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: 'cdi', label: 'CDI', color: 'text-blue-600' },
              { key: 'tesouro_selic', label: 'Tesouro Selic', color: 'text-emerald-600' },
              { key: 'cdb', label: 'CDB', color: 'text-purple-600' },
              { key: 'fii', label: 'Fundos Imobiliários (FII)', color: 'text-amber-600' },
            ].map(item => {
              const taxaVal = Number(taxas[item.key]) || 0;
              const melhor = taxaVal > rentabilidadeLiquida;
              return (
                <div key={item.key} className="border border-slate-200 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      step="0.01"
                      value={taxas[item.key]}
                      onChange={e => setTaxas(t => ({ ...t, [item.key]: e.target.value }))}
                      placeholder="0,00"
                      className="h-8 text-sm"
                    />
                    <span className="text-xs text-slate-400">%</span>
                  </div>
                  {taxaVal > 0 && (
                    <p className={`text-xs mt-1 font-medium ${melhor ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {melhor ? 'Melhor que o imóvel' : 'Imóvel é melhor'} ({(taxaVal - rentabilidadeLiquida).toFixed(2)} p.p.)
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-end mt-3">
            <Button size="sm" variant="outline" onClick={() => salvarTaxas(taxas)} className="border-[#1B3A5C] text-[#1B3A5C]">
              Salvar Taxas
            </Button>
          </div>
        </div>

        {/* Tabela mensal */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-700">Demonstrativo Mensal</h2>
              {todosMeses.length > 0 && (
                <div className="flex gap-1 items-center">
                  <button onClick={() => setMesesDemostrativo(todosMeses.slice(0, 6))} className="text-xs text-[#1B3A5C] hover:underline">Últimos 6</button>
                  <span className="text-slate-300 text-xs">|</span>
                  <button onClick={() => setMesesDemostrativo([...todosMeses])} className="text-xs text-[#1B3A5C] hover:underline">Todos</button>
                  <span className="text-slate-300 text-xs">|</span>
                  <button onClick={() => setMesesDemostrativo([])} className="text-xs text-slate-500 hover:underline">Limpar</button>
                </div>
              )}
            </div>
            {todosMeses.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {todosMeses.map(mk => (
                  <label key={mk} className="flex items-center gap-1 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={mesesDemoEfetivos.includes(mk)}
                      onChange={e => setMesesDemostrativo(prev => {
                        const base = prev === null ? todosMeses.slice(0, 6) : prev;
                        return e.target.checked ? [...base, mk] : base.filter(m => m !== mk);
                      })}
                      className="h-3 w-3"
                    />
                    {monthLabel(mk)}
                  </label>
                ))}
              </div>
            )}
          </div>
          {porMes.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Nenhum lançamento registrado ainda.</div>
          ) : porMesFiltrado.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Nenhum mês selecionado.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs">
                    <th className="text-left px-4 py-2 font-medium">Mês</th>
                    <th className="text-right px-4 py-2 font-medium">Despesas</th>
                    <th className="text-right px-4 py-2 font-medium">Receitas</th>
                    <th className="text-right px-4 py-2 font-medium">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {porMesFiltrado.map(row => {
                    const resultado = row.receitas - row.despesas;
                    return (
                      <tr key={row.mes} className="border-b border-slate-50 last:border-0">
                        <td className="px-4 py-2.5 text-slate-700">{monthLabel(row.mes)}</td>
                        <td className="px-4 py-2.5 text-right text-red-600 tabular-nums">{formatCurrency(row.despesas)}</td>
                        <td className="px-4 py-2.5 text-right text-green-600 tabular-nums">{formatCurrency(row.receitas)}</td>
                        <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${resultado > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(resultado)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                    <td className="px-4 py-2.5 text-slate-700">Total</td>
                    <td className="px-4 py-2.5 text-right text-red-600 tabular-nums">{formatCurrency(totaisFiltrado.despesas)}</td>
                    <td className="px-4 py-2.5 text-right text-green-600 tabular-nums">{formatCurrency(totaisFiltrado.receitas)}</td>
                    <td className={`px-4 py-2.5 text-right tabular-nums ${totaisFiltrado.resultado >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(totaisFiltrado.resultado)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Lista de lançamentos */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-700">
                Lançamentos ({lancamentosFiltrados.length}{lancamentosFiltrados.length !== lancamentos.length ? ` de ${lancamentos.length}` : ''})
              </h2>
              {todosMeses.length > 0 && (
                <div className="flex gap-1 items-center">
                  <button onClick={() => setMesesLancamentos(todosMeses.slice(0, 6))} className="text-xs text-[#1B3A5C] hover:underline">Últimos 6</button>
                  <span className="text-slate-300 text-xs">|</span>
                  <button onClick={() => setMesesLancamentos([...todosMeses])} className="text-xs text-[#1B3A5C] hover:underline">Todos</button>
                  <span className="text-slate-300 text-xs">|</span>
                  <button onClick={() => setMesesLancamentos([])} className="text-xs text-slate-500 hover:underline">Limpar</button>
                </div>
              )}
            </div>
            {todosMeses.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {todosMeses.map(mk => (
                  <label key={mk} className="flex items-center gap-1 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={mesesLancEfetivos.includes(mk)}
                      onChange={e => setMesesLancamentos(prev => {
                        const base = prev === null ? todosMeses.slice(0, 6) : prev;
                        return e.target.checked ? [...base, mk] : base.filter(m => m !== mk);
                      })}
                      className="h-3 w-3"
                    />
                    {monthLabel(mk)}
                  </label>
                ))}
              </div>
            )}
          </div>
          {lancamentos.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Nenhum lançamento. Clique em "Novo Lançamento".</div>
          ) : lancamentosFiltrados.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Nenhum lançamento no período selecionado.</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {lancamentosFiltrados.map(lanc => (
                <div key={lanc.id || Math.random()} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${lanc.natureza === 'receita' ? 'bg-green-500' : 'bg-red-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{lanc.tipo_nome}</p>
                    <p className="text-xs text-slate-400">{formatDate(lanc.data)}{lanc.comentario ? ` · ${lanc.comentario}` : ''}</p>
                  </div>
                  <p className={`text-sm font-semibold tabular-nums shrink-0 ${lanc.natureza === 'receita' ? 'text-green-600' : 'text-red-600'}`}>
                    {lanc.natureza === 'receita' ? '+' : '-'}{formatCurrency(lanc.valor)}
                  </p>
                  {!isSample && (
                    <div className="flex gap-0.5 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditLanc(lanc); setLancDialogOpen(true); }}>
                        <Pencil className="w-3 h-3 text-slate-400" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteLanc(lanc)}>
                        <Trash2 className="w-3 h-3 text-red-400" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dialog de Lançamento */}
      <LancamentoAluguelFormDialog
        open={lancDialogOpen}
        onOpenChange={v => { setLancDialogOpen(v); if (!v) setEditLanc(null); }}
        tipos={tipos}
        editLanc={editLanc}
        onSave={handleSaveLanc}
        onAddTipo={() => setTipoDialogOpen(true)}
      />

      {/* Dialog de Gerenciar Tipos */}
      <GerenciarTiposDialog
        open={gerenciarTiposOpen}
        onOpenChange={setGerenciarTiposOpen}
        tipos={tipos}
        onEdit={(t) => { setEditTipo(t); setTipoDialogOpen(true); }}
        onDelete={handleDeleteTipo}
        onAdd={() => { setEditTipo(null); setTipoDialogOpen(true); }}
      />

      {/* Dialog de Tipo */}
      <TipoLancamentoAluguelFormDialog
        open={tipoDialogOpen}
        onOpenChange={v => { setTipoDialogOpen(v); if (!v) setEditTipo(null); }}
        onSave={handleSaveTipo}
        editTipo={editTipo}
      />
    </div>
  );
}