import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, TrendingUp, BarChart3 } from 'lucide-react';
import { formatPercent, formatDate, statusLabels } from '@/lib/format';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const emptyForm = {
  nome: 'INCC', mes_referencia: '', valor: '', valor_acumulado: '', descricao: ''
};

const CORES = { INCC: '#E07B39', IPCA: '#1B3A5C', CDI: '#0891b2', 'IGP-M': '#7c3aed', SELIC: '#059669', outros: '#6b7280' };

export default function Indices() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filterNome, setFilterNome] = useState('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.IndiceMonetario.list('-created_date', 500);
      setItems(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm({ ...emptyForm, mes_referencia: new Date().toISOString().slice(0, 7) }); setEditing(null); setDialogOpen(true); };
  const openEdit = (item) => { setForm({ ...emptyForm, ...item, valor: item.valor || '', valor_acumulado: item.valor_acumulado || '' }); setEditing(item); setDialogOpen(true); };

  const handleSave = async () => {
    const payload = { ...form, valor: Number(form.valor) || 0, valor_acumulado: Number(form.valor_acumulado) || 0 };
    if (editing) await base44.entities.IndiceMonetario.update(editing.id, payload);
    else await base44.entities.IndiceMonetario.create(payload);
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Excluir este registro de índice?')) return;
    await base44.entities.IndiceMonetario.delete(id);
    loadData();
  };

  const filtered = items.filter(i => filterNome === 'all' || i.nome === filterNome)
    .sort((a, b) => (a.mes_referencia || '').localeCompare(b.mes_referencia || ''));

  const indicesDisponiveis = [...new Set(items.map(i => i.nome))];
  const chartData = filtered.map(i => ({ mes: i.mes_referencia, [i.nome]: i.valor_acumulado || i.valor }));

  const mergedChart = {};
  filtered.forEach(i => {
    if (!mergedChart[i.mes_referencia]) mergedChart[i.mes_referencia] = { mes: i.mes_referencia };
    mergedChart[i.mes_referencia][i.nome] = i.valor_acumulado || i.valor;
  });
  const chartFinal = Object.values(mergedChart).sort((a, b) => a.mes.localeCompare(b.mes));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-slate-200 border-t-[#E07B39] rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Índices Monetários</h1>
          <p className="text-slate-500 text-sm mt-1">Séries históricas de INCC, IPCA e outros</p>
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
            {indicesDisponiveis.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {chartFinal.length > 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-slate-500" />
            <h2 className="font-semibold text-slate-700 text-sm">Evolução dos Índices</h2>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartFinal}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="mes" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {indicesDisponiveis.filter(n => filterNome === 'all' || n === filterNome).map(n => (
                <Line key={n} type="monotone" dataKey={n} stroke={CORES[n] || '#6b7280'} strokeWidth={2} dot={{ r: 3 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Índice</th>
              <th className="text-left px-4 py-2">Mês Referência</th>
              <th className="text-right px-4 py-2">Variação Mensal</th>
              <th className="text-right px-4 py-2">Acumulado</th>
              <th className="text-left px-4 py-2">Descrição</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.slice().reverse().map(i => (
              <tr key={i.id} className="hover:bg-slate-50">
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CORES[i.nome] || '#6b7280' }} />
                    {i.nome}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-500">{i.mes_referencia}</td>
                <td className="px-4 py-2 text-right font-medium text-slate-700">{formatPercent(i.valor)}</td>
                <td className="px-4 py-2 text-right text-slate-500">{i.valor_acumulado ? formatPercent(i.valor_acumulado) : '—'}</td>
                <td className="px-4 py-2 text-slate-400 text-xs">{i.descricao || '—'}</td>
                <td className="px-4 py-2">
                  <div className="flex gap-1 justify-end">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(i)}><Pencil className="w-3 h-3 text-slate-500" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(i.id)}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-slate-400">Nenhum índice cadastrado.</td></tr>}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Editar Índice' : 'Novo Registro de Índice'}</DialogTitle></DialogHeader>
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
            <div><Label>Mês Referência (YYYY-MM) *</Label><Input value={form.mes_referencia} onChange={e => setForm(f => ({ ...f, mes_referencia: e.target.value }))} placeholder="2026-01" /></div>
            <div><Label>Variação Mensal (%) *</Label><Input type="number" step="0.01" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} /></div>
            <div><Label>Valor Acumulado (%)</Label><Input type="number" step="0.01" value={form.valor_acumulado} onChange={e => setForm(f => ({ ...f, valor_acumulado: e.target.value }))} /></div>
            <div className="col-span-2"><Label>Descrição</Label><Input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}