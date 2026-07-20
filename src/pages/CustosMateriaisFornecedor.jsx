import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Package, Filter, ChevronDown, ChevronRight } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

export default function CustosMateriaisFornecedor() {
  const { empreendimentoId } = useParams();
  const [empreendimento, setEmpreendimento] = useState(null);
  const [fornecedores, setFornecedores] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [itensNota, setItensNota] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filtroFornecedor, setFiltroFornecedor] = useState('all');
  const [filtroMaterial, setFiltroMaterial] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  const [openForn, setOpenForn] = useState(true);
  const [openMat, setOpenMat] = useState(true);
  const [openGrupos, setOpenGrupos] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const [emps, fors, lans, itens] = await Promise.all([
          base44.entities.Empreendimento.list('-created_date', 200),
          base44.entities.Fornecedor.list('-created_date', 500),
          base44.entities.LancamentoFinanceiro.list('-created_date', 1000),
          base44.entities.ItemNota.list('-created_date', 1000),
        ]);
        setEmpreendimento(emps.find(e => e.id === empreendimentoId) || null);
        setFornecedores(fors);
        setLancamentos(lans.filter(l => l.empreendimento_id === empreendimentoId));
        setItensNota(itens.filter(i => i.empreendimento_id === empreendimentoId));
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, [empreendimentoId]);

  const fornecedorNome = (id) => fornecedores.find(f => f.id === id)?.nome || '';

  const itensRows = itensNota.map(i => ({
    id: i.id,
    fornecedor: i.fornecedor_nome || fornecedorNome(i.fornecedor_id) || 'Sem fornecedor',
    material: i.item_descricao || '',
    data: i.data_emissao || '',
    nota: i.numero_nota || '',
    valor: i.valor_total || 0,
  }));
  const lancamentosComNota = new Set(itensNota.map(i => i.lancamento_id).filter(Boolean));
  const lansRows = lancamentos
    .filter(l => l.tipo === 'despesa' && !lancamentosComNota.has(l.id))
    .map(l => ({
      id: l.id,
      fornecedor: fornecedorNome(l.fornecedor_id) || 'Sem fornecedor',
      material: l.descricao || '',
      data: l.data_vencimento || l.data_pagamento || '',
      nota: l.numero_nota || '',
      valor: l.valor || 0,
    }));

  const rows = [...itensRows, ...lansRows].filter(r => {
    if (filtroFornecedor !== 'all' && r.fornecedor !== filtroFornecedor) return false;
    if (filtroMaterial && !r.material.toLowerCase().includes(filtroMaterial.toLowerCase())) return false;
    if (dataInicio && r.data && r.data < dataInicio) return false;
    if (dataFim && r.data && r.data > dataFim) return false;
    return true;
  });

  // Agrupamento por fornecedor
  const porFornecedor = {};
  rows.forEach(r => { porFornecedor[r.fornecedor] = (porFornecedor[r.fornecedor] || 0) + r.valor; });
  const fornecedoresData = Object.entries(porFornecedor)
    .map(([fornecedor, valor]) => ({ fornecedor, valor }))
    .sort((a, b) => b.valor - a.valor);

  // Agrupamento por material (independente do fornecedor)
  const porMaterial = {};
  rows.forEach(r => {
    const key = r.material || '(sem material)';
    if (!porMaterial[key]) porMaterial[key] = { material: key, valor: 0, itens: [] };
    porMaterial[key].valor += r.valor;
    porMaterial[key].itens.push(r);
  });
  const materiaisData = Object.values(porMaterial).sort((a, b) => b.valor - a.valor);

  const total = rows.reduce((s, r) => s + r.valor, 0);
  const limpar = () => { setFiltroFornecedor('all'); setFiltroMaterial(''); setDataInicio(''); setDataFim(''); };
  const toggleGrupo = (mat) => setOpenGrupos(s => ({ ...s, [mat]: !s[mat] }));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/relatorios" className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Custos por Material e Fornecedor</h1>
          <p className="text-slate-500 text-sm">{empreendimento?.nome || 'Empreendimento'}</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#E07B39]" />
          <h2 className="text-sm font-semibold text-slate-700">Filtros</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <Label className="text-xs text-slate-500 mb-1">Fornecedor</Label>
            <Select value={filtroFornecedor} onValueChange={setFiltroFornecedor}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {fornecedores.map(f => <SelectItem key={f.id} value={f.nome}>{f.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-slate-500 mb-1">Material / Item</Label>
            <Input value={filtroMaterial} onChange={e => setFiltroMaterial(e.target.value)} placeholder="Buscar material..." />
          </div>
          <div>
            <Label className="text-xs text-slate-500 mb-1">Data inicial</Label>
            <Input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs text-slate-500 mb-1">Data final</Label>
            <Input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} />
          </div>
        </div>
        <div className="mt-3"><Button variant="outline" onClick={limpar}>Limpar filtros</Button></div>
      </div>

      {/* Total por Fornecedor (recolhível) */}
      <div className="bg-white rounded-xl border border-slate-200 mb-6 overflow-hidden">
        <button
          onClick={() => setOpenForn(o => !o)}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#E07B39]" />
            <h2 className="text-sm font-semibold text-slate-700">Total por Fornecedor</h2>
          </div>
          {openForn ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
        </button>
        {openForn && (
          <div className="px-5 pb-4">
            {fornecedoresData.length > 0 ? (
              <div className="space-y-1">
                {fornecedoresData.map(f => (
                  <div key={f.fornecedor} className="flex items-center justify-between py-1.5 border-b border-slate-50">
                    <span className="text-sm text-slate-600">{f.fornecedor}</span>
                    <span className="text-sm font-medium text-red-600">
                      {formatCurrency(f.valor)}
                      <span className="text-xs text-slate-400 ml-2">{total > 0 ? ((f.valor / total) * 100).toFixed(1) : '0'}%</span>
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 font-semibold">
                  <span className="text-sm text-slate-700">Total</span>
                  <span className="text-sm text-[#1B3A5C]">{formatCurrency(total)}</span>
                </div>
              </div>
            ) : <p className="text-sm text-slate-400 text-center py-6">Nenhum custo encontrado com os filtros aplicados.</p>}
          </div>
        )}
      </div>

      {/* Total por Material (recolhível) */}
      <div className="bg-white rounded-xl border border-slate-200 mb-6 overflow-hidden">
        <button
          onClick={() => setOpenMat(o => !o)}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#E07B39]" />
            <h2 className="text-sm font-semibold text-slate-700">Total por Material</h2>
          </div>
          {openMat ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
        </button>
        {openMat && (
          <div className="px-5 pb-4">
            {materiaisData.length > 0 ? (
              <div className="space-y-1">
                {materiaisData.map(m => (
                  <div key={m.material} className="flex items-center justify-between py-1.5 border-b border-slate-50">
                    <span className="text-sm text-slate-600">{m.material}</span>
                    <span className="text-sm font-medium text-red-600">
                      {formatCurrency(m.valor)}
                      <span className="text-xs text-slate-400 ml-2">{total > 0 ? ((m.valor / total) * 100).toFixed(1) : '0'}%</span>
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 font-semibold">
                  <span className="text-sm text-slate-700">Total da obra</span>
                  <span className="text-sm text-[#1B3A5C]">{formatCurrency(total)}</span>
                </div>
              </div>
            ) : <p className="text-sm text-slate-400 text-center py-6">Nenhum material encontrado com os filtros aplicados.</p>}
          </div>
        )}
      </div>

      {/* Detalhamento agrupado por material (expansível) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700">Detalhamento ({rows.length})</h3>
        </div>
        {materiaisData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-2">Material</th>
                  <th className="text-left px-4 py-2">Fornecedor</th>
                  <th className="text-left px-4 py-2">Data</th>
                  <th className="text-left px-4 py-2">Nota</th>
                  <th className="text-right px-4 py-2">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {materiaisData.map(grupo => {
                  const open = openGrupos[grupo.material];
                  const pct = total > 0 ? (grupo.valor / total) * 100 : 0;
                  return (
                    <React.Fragment key={grupo.material}>
                      <tr
                        onClick={() => toggleGrupo(grupo.material)}
                        className="bg-slate-50/60 hover:bg-slate-100 cursor-pointer"
                      >
                        <td className="px-4 py-2 font-medium text-slate-700">
                          <span className="inline-flex items-center gap-1.5">
                            {open ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                            {grupo.material}
                            <span className="text-xs font-normal text-slate-400">({grupo.itens.length})</span>
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-400" colSpan={3}>
                          {formatCurrency(grupo.valor)} · {pct.toFixed(1)}% do total
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-red-600">{formatCurrency(grupo.valor)}</td>
                      </tr>
                      {open && grupo.itens
                        .sort((a, b) => (b.data || '').localeCompare(a.data || ''))
                        .map(r => (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2 pl-10 text-slate-500">{r.material}</td>
                            <td className="px-4 py-2 text-slate-700">{r.fornecedor}</td>
                            <td className="px-4 py-2 text-slate-500">{r.data ? new Date(r.data + 'T00:00:00').toLocaleDateString('pt-BR') : '—'}</td>
                            <td className="px-4 py-2 text-slate-500">{r.nota || '—'}</td>
                            <td className="px-4 py-2 text-right text-red-600">{formatCurrency(r.valor)}</td>
                          </tr>
                        ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold">
                <tr>
                  <td className="px-4 py-2 text-slate-700" colSpan={4}>Total da obra</td>
                  <td className="px-4 py-2 text-right text-[#1B3A5C]">{formatCurrency(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : <p className="text-sm text-slate-400 text-center py-8">Sem registros para os filtros selecionados.</p>}
      </div>
    </div>
  );
}