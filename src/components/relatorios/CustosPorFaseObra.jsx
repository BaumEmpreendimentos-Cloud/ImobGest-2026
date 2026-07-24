import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, ExternalLink } from 'lucide-react';
import InsumosAccordion from '@/components/relatorios/InsumosAccordion';

const cleanFaseName = (nome) => {
  if (!nome) return 'Não classificado';
  const limpo = String(nome).replace(/^\d+\s*-\s*/, '').trim();
  return limpo || 'Não classificado';
};

export default function CustosPorFaseObra({ empreendimentoId, lancamentos, itensNota, fornecedores }) {
  const fornecedorNome = (id) => fornecedores?.find((f) => f.id === id)?.nome || '';
  const filteredItens = itensNota.filter((i) => i.empreendimento_id === empreendimentoId);
  const lancamentosComNota = new Set(filteredItens.map((i) => i.lancamento_id).filter(Boolean));

  const custosPorFase = {};
  filteredItens.forEach((i) => {
    const fase = cleanFaseName(i.fase_obra_nome);
    custosPorFase[fase] = (custosPorFase[fase] || 0) + (i.valor_total || 0);
  });
  lancamentos
    .filter((l) => l.empreendimento_id === empreendimentoId && l.tipo === 'despesa' && !lancamentosComNota.has(l.id))
    .forEach((l) => {
      const fase = cleanFaseName(l.fase_obra_nome);
      custosPorFase[fase] = (custosPorFase[fase] || 0) + (l.valor || 0);
    });

  const buildOperacoes = (faseNome) => {
    const rows = [];
    filteredItens
      .filter((i) => cleanFaseName(i.fase_obra_nome) === faseNome)
      .forEach((i) => {
        const parent = lancamentos.find((l) => l.id === i.lancamento_id);
        rows.push({
          insumo: cleanFaseName(i.fase_obra_nome),
          fornecedor: i.fornecedor_nome || fornecedorNome(i.fornecedor_id) || '—',
          quantidade: i.quantidade ?? null,
          valor: i.valor_total || 0,
          pago: parent ? parent.status === 'pago' : false,
        });
      });
    lancamentos
      .filter(
        (l) =>
          l.empreendimento_id === empreendimentoId &&
          l.tipo === 'despesa' &&
          !lancamentosComNota.has(l.id) &&
          cleanFaseName(l.fase_obra_nome) === faseNome
      )
      .forEach((l) => {
        rows.push({
          insumo: cleanFaseName(l.fase_obra_nome),
          fornecedor: fornecedorNome(l.fornecedor_id) || '—',
          quantidade: null,
          valor: l.valor || 0,
          pago: l.status === 'pago',
        });
      });
    return rows;
  };

  const groups = Object.entries(custosPorFase)
    .map(([fase, valor]) => ({
      key: fase,
      label: fase,
      valor: Math.round(valor * 100) / 100,
      getOperacoes: () => buildOperacoes(fase),
    }))
    .sort((a, b) => b.valor - a.valor);
  const total = groups.reduce((s, g) => s + g.valor, 0);

  const headerExtra = (
    <Link
      to={`/custos-materiais/${empreendimentoId}`}
      className="text-xs text-[#1B3A5C] hover:underline flex items-center gap-1"
    >
      Detalhar por material/fornecedor <ExternalLink className="w-3 h-3" />
    </Link>
  );

  return (
    <InsumosAccordion
      title="Custos por Insumos"
      icon={Layers}
      iconColor="#E07B39"
      groups={groups}
      total={total}
      totalLabel="Total"
      emptyMessage="Nenhum custo por insumos encontrado. Vincule a etapa da obra nos lançamentos ou nos itens de nota para visualizar."
      headerExtra={headerExtra}
    />
  );
}