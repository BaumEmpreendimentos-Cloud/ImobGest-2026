import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Building2, TrendingUp, TrendingDown, Wallet, HardHat, Briefcase, PieChart, ArrowUpRight } from 'lucide-react';
import { formatCurrency, formatPercent, statusLabels } from '@/lib/format';
import EvolucaoProjetoTable from '@/components/relatorios/EvolucaoProjetoTable';
import { calcularRoe } from '@/lib/roe';
import { calcularTir } from '@/lib/tir';
import { monthLabel } from '@/lib/fluxoCaixa';

export default function DREConsolidado({ empreendimentos, lancamentos, contratos, parcelas, unidades, itensNota, fornecedores, fasesObra, detalhamentos }) {
  const [expanded, setExpanded] = useState({});

  const toggle = (id) => setExpanded(s => ({ ...s, [id]: !s[id] }));

  // Insumos da etapa VENDAS (CORRETAGEM e IMPOSTO SOBRE VENDAS)
  const faseVendas = (fasesObra || []).find(f => (f.nome || '').toUpperCase().includes('VENDAS'));
  const insumosVendas = (detalhamentos || []).filter(d => !faseVendas || d.fase_obra_id === faseVendas.id);
  const insumoCorretagem = insumosVendas.find(d => (d.nome || '').toUpperCase().includes('CORRETAGEM'));
  const insumoImposto = insumosVendas.find(d => (d.nome || '').toUpperCase().includes('IMPOSTO'));

  // Mão de Obra: categoria "mão de obra" + etapa "mão de obra" + insumo "alvenaria"
  const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const titleCase = (s) => { const v = (s || '').trim(); return v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : v; };
  const catMaoObraMatch = (c) => norm(c) === 'maodeobra';
  const faseMaoObraIds = new Set((fasesObra || []).filter(f => norm(f.nome) === 'maodeobra').map(f => f.id));
  const insumoAlvenariaIds = new Set((detalhamentos || []).filter(d => norm(d.nome) === 'alvenaria' || norm(d.nome).includes('alvenaria')).map(d => d.id));

  const buildDRE = (emp) => {
    const empLans = lancamentos.filter(l => l.empreendimento_id === emp.id);
    const empConts = contratos.filter(c => c.empreendimento_id === emp.id);
    const empPars = parcelas.filter(p => p.empreendimento_id === emp.id);
    const empUnids = unidades.filter(u => u.empreendimento_id === emp.id);

    // VGV
    const vgvVendido = empConts.filter(c => c.status !== 'rescindido').reduce((s, c) => s + (c.valor_total || 0), 0);
    const vgvVender = empUnids.filter(u => u.status === 'disponivel').reduce((s, u) => s + (u.valor_tabela || 0), 0);
    const vgvTotal = vgvVendido + vgvVender;

    // Recebido / A Receber (parcelas pagas + receitas lançadas e pagas)
    const recebidoParcelas = empPars.filter(p => p.status === 'paga').reduce((s, p) => s + (p.valor_pago || p.valor_atualizado || p.valor_original || 0), 0);
    const recebidoLancamentos = empLans.filter(l => l.tipo === 'receita' && l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);
    const recebido = recebidoParcelas + recebidoLancamentos;
    const aReceber = empConts.filter(c => c.status !== 'rescindido').reduce((s, c) => s + (c.valor_total || 0), 0) - recebidoParcelas;

    // Custos de Obra (diretos)
    const catVal = (cats) => empLans
      .filter(l => l.tipo === 'despesa' && cats.includes(l.categoria))
      .reduce((s, l) => s + (l.valor || 0), 0);

    // Previsto (orçamento): material = (custo_m2 - custo_mao_obra_m2) * metragem
    const custoMaterialPrevisto = ((emp.custo_m2 || 0) - (emp.custo_mao_obra_m2 || 0)) * (emp.metragem_construir || 0);
    const custoMaoObraPrevisto = (emp.custo_mao_obra_m2 || 0) * (emp.metragem_construir || 0);
    const custosObra = (emp.custo_m2 || 0) * (emp.metragem_construir || 0);

    // Realizado (lançamentos efetivos) — uma linha por categoria com itens lançados
    const realizadoPorCategoria = Object.entries(
      empLans.filter(l => l.tipo === 'despesa').reduce((acc, l) => {
        const cat = (l.categoria || 'Sem Categoria');
        acc[cat] = (acc[cat] || 0) + (l.valor || 0);
        return acc;
      }, {})
    ).map(([categoria, valor]) => ({ categoria, valor }))
     .sort((a, b) => b.valor - a.valor);
    // Mão de Obra paga: lançamentos pagos cuja categoria OU etapa seja "mão de obra"
    const maoObraPago = empLans.filter(l =>
      l.tipo === 'despesa' && l.status === 'pago' &&
      (catMaoObraMatch(l.categoria) || (l.fase_obra_id && faseMaoObraIds.has(l.fase_obra_id)))
    ).reduce((s, l) => s + (l.valor || 0), 0);
    const custosObraRealizado = realizadoPorCategoria.reduce((s, c) => s + c.valor, 0);

    // Terreno
    const valorTerreno = emp.valor_terreno || 0;

    // Despesas Operacionais
    const valPorInsumo = (detId) => detId ? empLans
      .filter(l => l.tipo === 'despesa' && l.detalhamento_id === detId)
      .reduce((s, l) => s + (l.valor || 0), 0) : 0;
    const despAdm = catVal(['administrativo']);
    const despMarketing = catVal(['marketing']);
    const despImpostos = catVal(['impostos']) + valPorInsumo(insumoImposto?.id);
    const despVendas = valPorInsumo(insumoCorretagem?.id);
    const despOutros = catVal(['outros']);
    const totalDespOper = despAdm + despMarketing + despImpostos + despVendas + despOutros;

    // Caixa
    const pagoDespesas = empLans.filter(l => l.tipo === 'despesa' && l.status === 'pago').reduce((s, l) => s + (l.valor || 0), 0);

    // Resultado Realizado (receitas recebidas - despesas pagas - terreno)
    const lucroLiquido = recebido - pagoDespesas - valorTerreno;
    const margemLiquida = vgvTotal > 0 ? (lucroLiquido / vgvTotal) * 100 : 0;

    // Resultado Bruto (projeção)
    const lucroBruto = vgvVendido - custosObra;
    const margemBruta = vgvVendido > 0 ? (lucroBruto / vgvVendido) * 100 : 0;

    // Lucro Previsto (projeção completa: VGV - comissões 6% - impostos - custos obra - despesas oper)
    const comissaoPrevista = vgvTotal * 0.06;
    const impostoPrevisto = (emp.aliquota_imposto_vendas || 0) * vgvTotal / 100;
    const vgvLiquido = vgvTotal - comissaoPrevista - impostoPrevisto;
    const despOperRestante = despAdm + despMarketing + despOutros;
    const lucroPrevisto = vgvLiquido - custosObra - despOperRestante - valorTerreno;
    const margemPrevista = vgvTotal > 0 ? (lucroPrevisto / vgvTotal) * 100 : 0;

    const totalDespesasPagas = pagoDespesas + valorTerreno;
    const saldoCaixa = recebido - totalDespesasPagas;

    // ROE: resultado do projeto (recebido + a receber) sobre o maior caixa utilizado + valor do terreno
    const lucroRoe = recebido + aReceber - pagoDespesas - valorTerreno;
    const roe = calcularRoe({ empreendimento: emp, lancamentos, parcelas, lucroLiquido: lucroRoe });
    // TIR (a.a.) do fluxo de caixa mensal do projeto, com o terreno como saída no mês de aquisição
    const tir = calcularTir({ empreendimento: emp, lancamentos, parcelas });

    return {
      vgvVendido, vgvVender, vgvTotal, recebido, aReceber,
      valorTerreno,
      custoMaterialPrevisto, custoMaoObraPrevisto,
      realizadoPorCategoria, maoObraPago, custosObraRealizado,
      custosObra,
      lucroBruto, margemBruta,
      comissaoPrevista, impostoPrevisto, vgvLiquido,
      despAdm, despMarketing, despImpostos, despVendas, despOutros, totalDespOper,
      lucroLiquido, lucroRoe, margemLiquida,
      lucroPrevisto, margemPrevista,
      pagoDespesas, totalDespesasPagas, saldoCaixa, roe, tir,
      numUnidades: empUnids.length,
      numVendidas: empUnids.filter(u => u.status === 'vendido').length,
    };
  };

  if (empreendimentos.length === 0) {
    return <p className="text-sm text-slate-400 text-center py-8">Nenhum projeto cadastrado.</p>;
  }

  return (
    <div className="space-y-4">
      {empreendimentos.map(emp => {
        const dre = buildDRE(emp);
        const isOpen = expanded[emp.id];

        return (
          <div key={emp.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {/* Cabeçalho clicável */}
            <button
              onClick={() => toggle(emp.id)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E07B39]/10 flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-[#E07B39]" />
                </div>
                <div className="text-left">
                  <h3 className="font-semibold text-slate-800 text-sm">{emp.nome}</h3>
                  <p className="text-xs text-slate-400">{dre.numVendidas}/{dre.numUnidades} unidades vendidas · {statusLabels[emp.status] || emp.status}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-slate-400">Resultado Realizado</p>
                  <p className={`font-bold text-sm ${dre.lucroLiquido >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(dre.lucroLiquido)}</p>
                </div>
                <div className="text-right hidden md:block">
                  <p className="text-xs text-slate-400">Margem</p>
                  <p className={`font-bold text-sm ${dre.margemLiquida >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatPercent(dre.margemLiquida)}</p>
                </div>
                {isOpen ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </div>
            </button>

            {/* DRE Detalhado */}
            {isOpen && (
              <div className="border-t border-slate-100 p-5 space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Coluna Esquerda: Receitas e Custos de Obra */}
                  <div className="space-y-4">
                    {/* Receitas */}
                    <div>
                      <div className="flex items-center gap-2 mb-2 pb-1 border-b border-slate-100">
                        <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                        <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Receitas (VGV)</h4>
                      </div>
                      <DRELine label="VGV Vendido" value={dre.vgvVendido} />
                      <DRELine label="VGV a Vender" value={dre.vgvVender} />
                      <DRELine label="VGV Total" value={dre.vgvTotal} bold />
                      <DRELine label="Comissões (6%)" value={dre.comissaoPrevista} expense />
                      <DRELine label="Impostos s/ Vendas" value={dre.impostoPrevisto} expense />
                      <DRELine label="VGV Líquido" value={dre.vgvLiquido} bold />
                    </div>

                    {/* Custos de Obra */}
                    <div>
                      <div className="flex items-center gap-2 mb-2 pb-1 border-b border-slate-100">
                        <HardHat className="w-3.5 h-3.5 text-[#E07B39]" />
                        <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Custos de Obra</h4>
                      </div>
                      <DRELine label="Terreno (Pago)" value={dre.valorTerreno} expense />
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Previsto (Orçamento)</p>
                      <DRELine label="Material (Previsto)" value={dre.custoMaterialPrevisto} expense />
                      <DRELine label="Mão de Obra (Prevista)" value={dre.custoMaoObraPrevisto} expense />
                      <DRELine label="Total Previsto" value={dre.custosObra} bold expense />
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1 mt-2">Realizado (Pago)</p>
                      <DRELine label="Mão de Obra (Paga)" value={dre.maoObraPago} expense />
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1 mt-2">Realizado por Categoria</p>
                      {dre.realizadoPorCategoria.map(c => (
                        <DRELine key={c.categoria} label={titleCase(c.categoria)} value={c.valor} expense />
                      ))}
                      <DRELine label="Total Realizado" value={dre.custosObraRealizado} bold expense />
                    </div>

                    {/* Lucro Bruto */}
                    <div className="bg-slate-50 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-3.5 h-3.5 text-slate-600" />
                          <span className="text-sm font-semibold text-slate-700">Lucro Bruto</span>
                        </div>
                        <span className={`font-bold text-sm ${dre.lucroBruto >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(dre.lucroBruto)}</span>
                      </div>
                      <p className="text-right text-xs text-slate-400 mt-1">Margem Bruta: {formatPercent(dre.margemBruta)}</p>
                    </div>
                  </div>

                  {/* Coluna Direita: Despesas Operacionais e Resultado */}
                  <div className="space-y-4">
                    {/* Despesas Operacionais */}
                    <div>
                      <div className="flex items-center gap-2 mb-2 pb-1 border-b border-slate-100">
                        <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                        <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Despesas Operacionais</h4>
                      </div>
                      <DRELine label="Administrativo" value={dre.despAdm} expense />
                      <DRELine label="Marketing" value={dre.despMarketing} expense />
                      <DRELine label="Impostos" value={dre.despImpostos} expense />
                      <DRELine label="Vendas (Comissões)" value={dre.despVendas} expense />
                      <DRELine label="Outros" value={dre.despOutros} expense />
                      <DRELine label="Total Despesas Oper." value={dre.totalDespOper} bold expense />
                    </div>

                    {/* Lucro Líquido (Realizado) */}
                    <div className={`rounded-lg p-3 ${dre.lucroLiquido >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <PieChart className="w-3.5 h-3.5 text-slate-600" />
                          <span className="text-sm font-semibold text-slate-700">Lucro Líquido (Realizado)</span>
                        </div>
                        <span className={`font-bold text-base ${dre.lucroLiquido >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(dre.lucroLiquido)}</span>
                      </div>
                      <p className="text-right text-xs text-slate-400 mt-1">Receitas Recebidas - Despesas Pagas</p>
                    </div>

                    {/* Lucro Previsto */}
                    <div className="rounded-lg p-3 bg-blue-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                          <span className="text-sm font-semibold text-slate-700">Lucro Previsto</span>
                        </div>
                        <span className={`font-bold text-base ${dre.lucroPrevisto >= 0 ? 'text-blue-600' : 'text-red-600'}`}>{formatCurrency(dre.lucroPrevisto)}</span>
                      </div>
                      <p className="text-right text-xs text-slate-400 mt-1">Margem Prevista: {formatPercent(dre.margemPrevista)}</p>
                    </div>

                    {/* Caixa */}
                    <div>
                      <div className="flex items-center gap-2 mb-2 pb-1 border-b border-slate-100">
                        <Wallet className="w-3.5 h-3.5 text-blue-500" />
                        <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Caixa</h4>
                      </div>
                      <DRELine label="Recebido (Parcelas + Receitas)" value={dre.recebido} />
                      <DRELine label="A Receber (Contratos)" value={dre.aReceber} />
                      <DRELine label="Despesas Pagas (+ Terreno)" value={dre.totalDespesasPagas} expense />
                      <DRELine label="Saldo de Caixa" value={dre.saldoCaixa} bold />
                      <div className="flex items-center justify-between py-1.5 border-t border-slate-100 mt-0.5">
                        <span className="text-sm font-semibold text-slate-700">ROE</span>
                        <span className={`text-sm font-bold tabular-nums ${dre.roe.roe == null ? 'text-slate-400' : dre.roe.roe >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {dre.roe.roe == null ? '—' : formatPercent(dre.roe.roe)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 text-right">
                        Resultado {formatCurrency(dre.lucroRoe)} (recebido + a receber) sobre capital empregado {formatCurrency(dre.roe.capitalEmpregado)} (maior caixa usado {formatCurrency(dre.roe.maiorCaixaUtilizado)} + terreno {formatCurrency(dre.roe.valorTerreno)})
                      </p>
                      <div className="flex items-center justify-between py-1.5 border-t border-slate-100 mt-0.5">
                        <span className="text-sm font-semibold text-slate-700">TIR (a.a.)</span>
                        <span className={`text-sm font-bold tabular-nums ${dre.tir.tirAnual == null ? 'text-slate-400' : dre.tir.tirAnual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {dre.tir.tirAnual == null ? '—' : formatPercent(dre.tir.tirAnual)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 text-right">
                        Fluxo de {monthLabel(dre.tir.inicioKey)} a {monthLabel(dre.tir.fimKey)} ({dre.tir.periodoMeses} meses), com o terreno no mês de aquisição
                      </p>
                    </div>
                  </div>
                </div>
                <EvolucaoProjetoTable empreendimento={emp} lancamentos={lancamentos} contratos={contratos} comissaoPrevista={dre.comissaoPrevista} impostoPrevista={dre.impostoPrevisto} maoObraPago={dre.maoObraPago} fasesObra={fasesObra} detalhamentos={detalhamentos} />

                <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Custos por Insumos</p>
                    <p className="text-xs text-slate-400">Detalhamento por material e fornecedor</p>
                  </div>
                  <Link
                    to={`/custos-materiais/${emp.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E07B39] hover:underline"
                  >
                    Ver detalhes <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DRELine({ label, value, bold, expense }) {
  return (
    <div className={`flex items-center justify-between py-1.5 ${bold ? 'border-t border-slate-100 mt-0.5' : ''}`}>
      <span className={`text-sm ${bold ? 'font-semibold text-slate-700' : 'text-slate-500'}`}>{label}</span>
      <span className={`text-sm tabular-nums ${bold ? 'font-bold' : ''} ${expense ? (bold ? 'text-red-600' : 'text-red-500') : (bold ? 'text-slate-700' : 'text-slate-600')}`}>
        {formatCurrency(value)}
      </span>
    </div>
  );
}