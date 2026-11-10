import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, BarChart3 } from 'lucide-react';
import { formatPercent } from '@/lib/format';
import MonthInput from '@/components/ui/month-input';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { calcularAcumulados, acumuladoNoMes } from '@/lib/indices';
import { useAuth } from '@/lib/AuthContext';

const emptyForm = {
  nome: 'INCC', mes_referencia: '', valor: '', descricao: ''
};

const CORES = { INCC: '#E07B39', IPCA: '#1B3A5C', CDI: '#0891b2', 'IGP-M': '#7c3aed', SELIC: '#059669', outros: '#6b7280' };
const ORDEM_COLUNAS = ['INCC', 'IPCA', 'CDI', 'IGP-M', 'SELIC', 'outros'];

export default function Indices() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [filterNome, setFilterNome] = useState('all');
  const [chartModo, setChartModo] = useState('ac12');
  const [chartPeriodo, setChartPeriodo] = useState('18');
  const [chartSel, setChartSel] = useState(null);
  const [editMes, setEditMes] = useState(null);
  const [editForm, setEditForm] = useState({});

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      let todos = [];
      let cursor;
      for (let paginas = 0; paginas < 10; paginas += 1) {
        const page = await base44.entities.IndiceMonetario.list({ sort: '-created_date', limit: 500, ...(cursor ? { cursor } : {}) });
        todos = todos.concat(page.items || []);
        if (!page.has_more) break;
        cursor = page.next_cursor;
      }
      setItems(todos);
      return todos;
    } catch (e) { console.error(e); return []; }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Recalcula e grava os acumulados (12 e 6 meses) de todos os lançamentos do índice,
  // incluindo os meses já registrados.
  const sincronizarAcumulados = async (lista) => {
    const mapa = calcularAcumulados(lista);
    const mudancas = [];
    lista.forEach((i) => {
      const mes = (i.mes_referencia || '').replace('/', '-');
      const c = mapa[`${i.nome}|${mes}`];
      if (!c) return;
      const ac12 = Number(c.ac12.toFixed(2));
      const ac6 = Number(c.ac6.toFixed(2));
      if (
        Math.abs((Number(i.valor_acumulado) || 0) - ac12) > 0.005 ||
        Math.abs((Number(i.valor_acumulado_6m) || 0) - ac6) > 0.005
      ) {
        mudancas.push({ id: i.id, valor_acumulado: ac12, valor_acumulado_6m: ac6 });
      }
    });
    if (!mudancas.length) return;
    await base44.entities.IndiceMonetario.bulkUpdate(mudancas);
    await loadData(true);
  };

  const sincronizado = useRef(false);
  useEffect(() => {
    if (loading || !items.length || sincronizado.current) return;
    if (user?.role !== 'admin') return;
    sincronizado.current = true;
    sincronizarAcumulados(items).catch((e) => console.error(e));
  }, [loading, items, user]);

  const openCreate = () => { setForm({ ...emptyForm, mes_referencia: new Date().toISOString().slice(0, 7) }); setDialogOpen(true); };

  const handleSave = async () => {
    if (!/^\d{4}-\d{2}$/.test(form.mes_referencia)) { alert('Informe um mês válido no formato MM/AAAA.'); return; }
    const previa = acumuladoNoMes(items, form.nome, form.mes_referencia, form.valor);
    const payload = {
      nome: form.nome,
      mes_referencia: form.mes_referencia,
      descricao: form.descricao || '',
      valor: Number(form.valor) || 0,
      valor_acumulado: Number(previa.ac12.toFixed(2)),
      valor_acumulado_6m: Number(previa.ac6.toFixed(2)),
    };
    await base44.entities.IndiceMonetario.create(payload);
    setDialogOpen(false);
    const data = await loadData(true);
    await sincronizarAcumulados(data);
  };

  // Colunas a exibir (todos os índices presentes, ou apenas o filtrado)
  const colunas = Array.from(new Set(items.map(i => i.nome).filter(Boolean)))
    .sort((a, b) => {
      const ia = ORDEM_COLUNAS.indexOf(a), ib = ORDEM_COLUNAS.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  const colunasVisiveis = filterNome === 'all' ? colunas : colunas.filter(c => c === filterNome);

  // Seleção de índices exibidos no gráfico (independente do filtro da tabela)
  const chartIndices = chartSel === null ? colunas : colunas.filter(c => chartSel.includes(c));
  const toggleChartIndice = (nome) => {
    const atual = chartSel === null ? colunas : chartSel;
    setChartSel(atual.includes(nome) ? atual.filter(c => c !== nome) : [...atual, nome]);
  };

  // Agrupa por mês: mes_referencia -> { mes, [indiceNome]: { id, valor, valor_acumulado, descricao } }
  const normalizeMes = (m) => (m || '').replace('/', '-');
  const formatMes = (m) => { const p = normalizeMes(m).split('-'); return p.length === 2 ? `${p[1]}/${p[0]}` : m; };
  const mesesMap = {};
  items.forEach(i => {
    const m = normalizeMes(i.mes_referencia);
    if (!/^\d{4}-\d{2}$/.test(m)) return;
    if (!mesesMap[m]) mesesMap[m] = { mes: m };
    if (i.nome) mesesMap[m][i.nome] = { id: i.id, valor: i.valor, valor_acumulado: i.valor_acumulado, descricao: i.descricao };
  });
  const meses = Object.values(mesesMap).sort((a, b) => b.mes.localeCompare(a.mes)); // mais recente primeiro

  const acumulados = calcularAcumulados(items);
  const previaCriacao = acumuladoNoMes(items, form.nome, form.mes_referencia, form.valor);

  // Gráfico — série histórica conforme o modo escolhido (acumulado 12m ou 6m)
  const mergedChart = {};
  items.forEach(i => {
    const m = normalizeMes(i.mes_referencia);
    if (!/^\d{4}-\d{2}$/.test(m)) return;
    if (!mergedChart[m]) mergedChart[m] = { mes: m };
    const chave = `${i.nome}|${m}`;
    const ac = acumulados[chave];
    mergedChart[m][i.nome] = chartModo === 'ac6'
      ? (ac ? ac.ac6 : (i.valor_acumulado_6m ?? i.valor))
      : (ac ? ac.ac12 : (i.valor_acumulado ?? i.valor));
  });
  const chartFinal = Object.values(mergedChart).sort((a, b) => a.mes.localeCompare(b.mes));

  // Período exibido no gráfico — padrão de 18 meses
  const PERIODOS_GRAFICO = [
    { v: '6', label: 'Últimos 6 meses' },
    { v: '12', label: 'Últimos 12 meses' },
    { v: '18', label: 'Últimos 18 meses' },
    { v: '24', label: 'Últimos 24 meses' },
    { v: '36', label: 'Últimos 36 meses' },
    { v: 'all', label: 'Todo o histórico' },
  ];
  const chartData = chartPeriodo === 'all' ? chartFinal : chartFinal.slice(-Number(chartPeriodo));

  const openEditMes = (row) => {
    const novo = {};
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'mes') return;
      novo[k] = { id: v.id, valor: v.valor ?? '', valor_acumulado: v.valor_acumulado ?? '', descricao: v.descricao || '' };
    });
    setEditForm(novo);
    setEditMes(row.mes);
  };

  const handleSaveMes = async () => {
    const updates = Object.values(editForm).map(f =>
      base44.entities.IndiceMonetario.update(f.id, {
        valor: Number(f.valor) || 0,
        descricao: f.descricao || '',
      })
    );
    await Promise.all(updates);
    setEditMes(null);
    const data = await loadData(true);
    await sincronizarAcumulados(data);
  };

  const handleDeleteMes = async (row) => {
    const ids = Object.entries(row).filter(([k]) => k !== 'mes').map(([, v]) => v.id);
    if (!confirm(`Excluir todos os índices do mês ${row.mes}? (${ids.length} registro(s))`)) return;
    await Promise.all(ids.map(id => base44.entities.IndiceMonetario.delete(id)));
    const data = await loadData(true);
    await sincronizarAcumulados(data);
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Índices Monetários</h1>
          <p className="text-slate-500 text-sm mt-1">Séries históricas de INCC, IPCA e CDI — visão consolidada por mês</p>
        </div>
        <Button onClick={openCreate} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
          <Plus className="w-4 h-4 mr-1" /> Novo Registro
        </Button>
      </div>

      <div className="mb-4">
        <Select value={filterNome} onValueChange={setFilterNome}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Índice" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Índices</SelectItem>
            {colunas.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {chartFinal.length > 1 && colunas.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-500" />
              <h2 className="font-semibold text-slate-700 text-sm">Evolução dos Índices</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={chartPeriodo} onValueChange={setChartPeriodo}>
                <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PERIODOS_GRAFICO.map(p => <SelectItem key={p.v} value={p.v}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={chartModo} onValueChange={setChartModo}>
                <SelectTrigger className="w-56 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ac12">Acumulado 12 meses</SelectItem>
                  <SelectItem value="ac6">Acumulado 6 meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {colunas.map(n => {
              const ativo = chartIndices.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleChartIndice(n)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${ativo ? 'bg-slate-50 border-slate-300 text-slate-700' : 'bg-white border-slate-200 text-slate-400'}`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ativo ? (CORES[n] || '#6b7280') : '#cbd5e1' }} />
                  {n}
                </button>
              );
            })}
          </div>

          {chartIndices.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">Selecione ao menos um índice acima para visualizar o gráfico.</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={formatMes} minTickGap={18} />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" width={44} tickFormatter={(v) => `${Number(v).toFixed(0)}%`} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v, n) => [`${formatPercent(v)}`, n]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {chartIndices.map(n => (
                  <Line key={n} type="monotone" dataKey={n} stroke={CORES[n] || '#6b7280'} strokeWidth={2} dot={{ r: 3 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2 whitespace-nowrap">Mês</th>
                {colunasVisiveis.map(n => (
                  <th key={n} className="text-right px-4 py-2 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CORES[n] || '#6b7280' }} />
                      {n}
                    </span>
                  </th>
                ))}
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {meses.map(row => (
                <tr key={row.mes} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-slate-700 whitespace-nowrap">{formatMes(row.mes)}</td>
                  {colunasVisiveis.map(n => {
                    const cell = row[n];
                    return (
                      <td key={n} className="px-4 py-2 text-right tabular-nums whitespace-nowrap">
                        {cell ? (
                          <>
                            <div>{formatPercent(cell.valor)}</div>
                            {acumulados[`${n}|${row.mes}`] && (
                              <div className="text-[10px] text-slate-400 font-normal">
                                12m: {formatPercent(acumulados[`${n}|${row.mes}`].ac12)}
                              </div>
                            )}
                            {acumulados[`${n}|${row.mes}`] && (
                              <div className="text-[10px] text-slate-400 font-normal">
                                6m: {formatPercent(acumulados[`${n}|${row.mes}`].ac6)}
                              </div>
                            )}
                          </>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                    );
                  })}
                  <td className="px-4 py-2">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEditMes(row)} title="Editar mês"><Pencil className="w-3 h-3 text-slate-500" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDeleteMes(row)} title="Excluir mês"><Trash2 className="w-3 h-3 text-red-400" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {meses.length === 0 && <tr><td colSpan={colunasVisiveis.length + 2} className="py-8 text-center text-slate-400">Nenhum índice cadastrado.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dialog: novo registro (simples) */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Novo Registro de Índice</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label>Índice *</Label>
              <Select value={form.nome} onValueChange={v => setForm(f => ({ ...f, nome: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCC">INCC</SelectItem>
                  <SelectItem value="IPCA">IPCA</SelectItem>
                  <SelectItem value="CDI">CDI</SelectItem>
                  <SelectItem value="IGP-M">IGP-M</SelectItem>
                  <SelectItem value="SELIC">SELIC</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Mês Referência (MM/AAAA) *</Label><MonthInput value={form.mes_referencia} onChange={v => setForm(f => ({ ...f, mes_referencia: v }))} /></div>
            <div><Label>Variação Mensal (%) *</Label><Input type="number" step="0.01" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} /></div>
            <div>
              <Label>Acumulado 12 Meses (%)</Label>
              <Input readOnly value={previaCriacao.ac12.toFixed(2)} className="bg-slate-50 text-slate-600" />
              <p className="text-[11px] text-slate-400 mt-1">Calculado com {previaCriacao.qtd12} mês(es) lançado(s).</p>
            </div>
            <div>
              <Label>Acumulado 6 Meses (%)</Label>
              <Input readOnly value={previaCriacao.ac6.toFixed(2)} className="bg-slate-50 text-slate-600" />
              <p className="text-[11px] text-slate-400 mt-1">Calculado com {previaCriacao.qtd6} mês(es) lançado(s).</p>
            </div>
            <div className="col-span-2"><Label>Descrição</Label><Input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: editar todos os índices de um mês */}
      <Dialog open={!!editMes} onOpenChange={(v) => !v && setEditMes(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar Índices — {formatMes(editMes)}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {Object.entries(editForm).length === 0 && <p className="text-sm text-slate-400">Nenhum índice para editar neste mês.</p>}
            {Object.entries(editForm).map(([nome, f]) => (
              <div key={nome} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CORES[nome] || '#6b7280' }} />
                  <span className="font-medium text-slate-700">{nome}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-slate-500">Variação Mensal (%)</Label><Input type="number" step="0.01" value={f.valor} onChange={e => setEditForm(prev => ({ ...prev, [nome]: { ...prev[nome], valor: e.target.value } }))} /></div>
                  <div>
                    <Label className="text-xs text-slate-500">Acumulado 12 Meses (%)</Label>
                    <Input readOnly value={acumuladoNoMes(items, nome, editMes, f.valor).ac12.toFixed(2)} className="bg-slate-50 text-slate-600" />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Acumulado 6 Meses (%)</Label>
                    <Input readOnly value={acumuladoNoMes(items, nome, editMes, f.valor).ac6.toFixed(2)} className="bg-slate-50 text-slate-600" />
                  </div>
                  <div className="col-span-2"><Label className="text-xs text-slate-500">Descrição</Label><Input value={f.descricao} onChange={e => setEditForm(prev => ({ ...prev, [nome]: { ...prev[nome], descricao: e.target.value } }))} /></div>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMes(null)}>Cancelar</Button>
            <Button onClick={handleSaveMes} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}